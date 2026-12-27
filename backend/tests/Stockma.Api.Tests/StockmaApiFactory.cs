using System.Net.Http.Headers;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Stockma.Api.Middleware;
using Stockma.Application.Common;
using Stockma.Application.Identity;
using Stockma.Domain.Entities;
using Npgsql;
using Stockma.Infrastructure.Persistence;
using Stockma.Infrastructure.Tenants;
using Stockma.Testing;
using Testcontainers.PostgreSql;

namespace Stockma.Api.Tests;

public sealed class StockmaApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AppUserPassword = "app_user_api_test_pwd";
    private const string SeedUserPassword = "Contrasena-Larga-1";
    private const string DefaultDeviceId = "api-test-device-0001";

    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:16-alpine")
        .WithDatabase("stockma_api_test")
        .WithUsername("postgres")
        .WithPassword("postgres")
        .WithLogger(new QuietTestcontainersLogger())
        .Build();

    public string SuperuserConnectionString => _container.GetConnectionString();

    public string AppUserConnectionString =>
        new NpgsqlConnectionStringBuilder(SuperuserConnectionString)
        {
            Username = "app_user",
            Password = AppUserPassword,
        }.ConnectionString;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(Environments.Development);
        builder.UseSetting("RateLimiting:Auth:PermitPerWindow", "1000");

        builder.ConfigureLogging(logging =>
        {
            logging.SetMinimumLevel(LogLevel.Warning);
            logging.AddFilter("Microsoft.EntityFrameworkCore", LogLevel.Warning);
            logging.AddFilter("Microsoft.AspNetCore", LogLevel.Warning);
        });

        builder.ConfigureAppConfiguration((_, configuration) =>
        {
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:Postgres"] = AppUserConnectionString,
                ["Jwt:Key"] = "clave-de-firma-para-tests-de-al-menos-32-bytes-de-largo",
                ["Jwt:Issuer"] = "stockma-api",
                ["Jwt:Audience"] = "stockma-web",
                ["Jwt:ExpiresMinutes"] = "15",
                [CorsConfigurationCheck.SectionName + ":0"] = "https://test.local",

                // appsettings.Development.json fija Default=Debug y sube AspNetCore a
                // Information; en tests solo queremos warnings reales, no el arranque
                // completo del host ni los logs esperados de arranque fallido.
                ["Logging:LogLevel:Default"] = "Warning",
                ["Logging:LogLevel:Microsoft.AspNetCore"] = "Warning",
                ["Logging:LogLevel:Microsoft.Extensions.Hosting"] = "None",
                ["Logging:LogLevel:Microsoft.EntityFrameworkCore.Database.Command"] = "None",
                ["Logging:LogLevel:Microsoft.EntityFrameworkCore.Update"] = "None",
                ["Logging:LogLevel:LuckyPennySoftware.MediatR.License"] = "None",
                ["Logging:LogLevel:Stockma.Infrastructure.Identity.ConsoleSmsSender"] = "None",
                ["Logging:LogLevel:Stockma.Api"] = "Error",
            });
        });
    }

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        var tenantContext = new TenantContext();
        tenantContext.Set(Guid.NewGuid());

        await using var owner = new StockmaDbContext(
            new DbContextOptionsBuilder<StockmaDbContext>().UseNpgsql(SuperuserConnectionString).Options,
            tenantContext);

        await owner.Database.MigrateAsync();
        await owner.Database.ExecuteSqlRawAsync($"ALTER ROLE app_user PASSWORD '{AppUserPassword}';");
    }

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        await _container.DisposeAsync();
    }

    public HttpClient CreateAuthenticatedClient(
        Guid headerTenantId,
        Guid tokenTenantId,
        string role = TenantRoles.Member,
        Guid? userId = null,
        string deviceId = DefaultDeviceId)
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.Add(TenantMiddleware.HeaderName, headerTenantId.ToString());

        using var scope = Services.CreateScope();
        var tenantContext = scope.ServiceProvider.GetRequiredService<ITenantContext>();
        tenantContext.Set(tokenTenantId);

        var actorId = userId ?? SeedUser(scope, tokenTenantId, role);

        var accounts = scope.ServiceProvider.GetRequiredService<IUserAccounts>();
        var familyOwner = accounts.FindByIdAsync(actorId).GetAwaiter().GetResult() is null
            ? SeedUser(scope, tokenTenantId, role)
            : actorId;

        var refreshTokens = scope.ServiceProvider.GetRequiredService<IRefreshTokens>();
        var refreshToken = RefreshToken.IssueForNewFamily(
            tokenTenantId,
            familyOwner,
            deviceId,
            tokenHash: Guid.NewGuid().ToString("N"),
            issuedAt: DateTimeOffset.UtcNow,
            sessionIdleTimeoutMinutes: 30,
            refreshTokenLifetimeHours: 8);

        refreshTokens.AddAsync(refreshToken).GetAwaiter().GetResult();
        refreshTokens.SaveChangesAsync().GetAwaiter().GetResult();

        var tokens = scope.ServiceProvider.GetRequiredService<IJwtTokenService>();
        var token = tokens.Create(actorId, tokenTenantId, refreshToken.FamilyId, [role]);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token.Value);

        return client;
    }

    private static Guid SeedUser(IServiceScope scope, Guid tenantId, string role)
    {
        var accounts = scope.ServiceProvider.GetRequiredService<IUserAccounts>();
        var email = $"{role}-{Guid.NewGuid():N}@droga.co";

        return accounts
            .CreateAsync(new NewUser(tenantId, email, SeedUserPassword, "+573001234567", role))
            .GetAwaiter()
            .GetResult();
    }

    public HttpClient CreateAuthenticatedClient(Guid tenantId, string role = TenantRoles.Member) =>
        CreateAuthenticatedClient(tenantId, tenantId, role);
}
