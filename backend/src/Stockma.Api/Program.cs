using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Stockma.Api;
using Stockma.Api.Cli;
using Stockma.Api.Middleware;
using Stockma.Application.Common;
using Stockma.Application.Identity;
using Stockma.Application.DependencyInjection;
using Stockma.Infrastructure.DependencyInjection;
using Stockma.Infrastructure.Email;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });
builder.Services.Configure<ApiBehaviorOptions>(options =>
    options.InvalidModelStateResponseFactory = context => ProblemResponses.ValidationFailed(context.ModelState));
builder.Services.AddOpenApi();
builder.Services
    .AddOptions<ForwardedHeadersOptions>()
    .Configure(options =>
        ForwardedHeadersSetup.Configure(options, builder.Configuration.GetSection(ForwardedHeadersSetup.SectionName)))
    .ValidateOnStart();

var jwt = builder.Configuration.GetSection("Jwt");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwt["Issuer"],
            ValidAudience = jwt["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwt["Key"] ?? string.Empty)),
            ClockSkew = TimeSpan.Zero,
            NameClaimType = "sub",
            RoleClaimType = StockmaClaimTypes.Role,
        };
        options.MapInboundClaims = false;
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var sidValue = context.Principal?.FindFirst(StockmaClaimTypes.SessionId)?.Value;
                var tidValue = context.Principal?.FindFirst(StockmaClaimTypes.TenantId)?.Value;

                if (!Guid.TryParse(sidValue, out var sessionId) || !Guid.TryParse(tidValue, out var tenantId))
                {
                    context.Fail("Token sin sesión revocable");
                    return;
                }

                var tenantContext = context.HttpContext.RequestServices.GetRequiredService<ITenantContext>();
                tenantContext.Set(tenantId);

                var refreshTokens = context.HttpContext.RequestServices.GetRequiredService<IRefreshTokens>();
                if (!await refreshTokens.IsFamilyActiveAsync(sessionId, context.HttpContext.RequestAborted))
                {
                    context.Fail("Sesión revocada");
                }
            }
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();

    options.AddPolicy(
        AuthorizationPolicies.TenantAdmin,
        policy => policy.RequireRole(TenantRoles.TenantAdmin));

    options.AddPolicy(
        AuthorizationPolicies.PlatformOwner,
        policy => policy.RequireRole(PlatformRoles.PlatformOwner));
});

var authRateLimit = builder.Configuration.GetSection("RateLimiting:Auth");
var authPermitLimit = authRateLimit.GetValue("PermitPerWindow", RateLimitPolicies.PermitPerWindow);
var authWindowSeconds = authRateLimit.GetValue("WindowSeconds", (int)RateLimitPolicies.Window.TotalSeconds);

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = (context, cancellationToken) => ProblemResponses.WriteRateLimitedAsync(context.HttpContext, cancellationToken);

    options.AddPolicy(
        RateLimitPolicies.Auth,
        httpContext => RateLimitPartition.GetFixedWindowLimiter(
            httpContext.Connection.RemoteIpAddress?.ToString() ?? "sin-ip",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = authPermitLimit,
                Window = TimeSpan.FromSeconds(authWindowSeconds),
                QueueLimit = 0,
            }));
});
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddSmsSender(builder.Configuration, builder.Environment.IsDevelopment());
builder.Services.AddBrevoEmailSender(builder.Configuration, builder.Environment.IsDevelopment());
builder.Services.AddHostedService<EmailBackgroundService>();

if (RuntimeDatabaseRoleCheck.AppliesTo(builder.Environment))
{
    builder.Services.AddHostedService<RuntimeDatabaseRoleCheck>();
}

var allowedCorsOrigins = CorsConfigurationCheck.AllowedOrigins(builder.Configuration);

builder.Services.AddCors(options =>
    options.AddPolicy(
        "Frontend",
        policy => policy
            .WithOrigins(allowedCorsOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .WithExposedHeaders("Content-Disposition")
            .AllowCredentials()));

if (CorsConfigurationCheck.AppliesTo(builder.Environment))
{
    builder.Services.AddHostedService<CorsConfigurationCheck>();
}

var app = builder.Build();

if (args.Length > 0 && string.Equals(args[0], BootstrapAdminCommandLine.CommandName, StringComparison.OrdinalIgnoreCase))
{
    return await BootstrapAdminCommandLine.RunAsync(args, app.Services, Console.Out, Console.Error);
}

if (args.Length > 0 && string.Equals(args[0], BootstrapDemoCommandLine.CommandName, StringComparison.OrdinalIgnoreCase))
{
    return await BootstrapDemoCommandLine.RunAsync(args, app.Services, Console.Out, Console.Error);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

app.UseForwardedHeaders();

app.UseCors("Frontend");

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseMiddleware<DomainExceptionMiddleware>();

app.UseRateLimiter();

app.UseAuthentication();

app.UseMiddleware<TenantMiddleware>();

app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();

app.MapControllers();

if (app.Environment.IsDevelopment())
{
    await EnsureLocalPostgresAsync(app);

    using var scope = app.Services.CreateScope();
    var dbOptions = scope.ServiceProvider.GetRequiredService<DbContextOptions<Stockma.Infrastructure.Persistence.StockmaDbContext>>();
    var tenantContext = scope.ServiceProvider.GetRequiredService<Stockma.Application.Common.ITenantContext>();
    using var db = new Stockma.Infrastructure.Persistence.StockmaDbContext(
        new DbContextOptionsBuilder<Stockma.Infrastructure.Persistence.StockmaDbContext>(dbOptions)
            .UseLoggerFactory(Microsoft.Extensions.Logging.Abstractions.NullLoggerFactory.Instance)
            .Options,
        tenantContext);

    const int maxAttempts = 10;
    for (var attempt = 1; attempt <= maxAttempts; attempt++)
    {
        try
        {
            if (await db.Database.CanConnectAsync())
            {
                try
                {
                    await db.Database.MigrateAsync();
                    app.Logger.LogInformation("Base de datos verificada y migraciones aplicadas.");
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    app.Logger.LogWarning("No se pudo migrar la BD de desarrollo automáticamente ({Message}). Continuamos sin bloquear el arranque.", ex.Message);
                }

                break;
            }

            if (attempt == maxAttempts)
            {
                app.Logger.LogWarning("No se pudo conectar a PostgreSQL en desarrollo. Verifica Docker/PostgreSQL.");
                break;
            }

            app.Logger.LogWarning("PostgreSQL no disponible (intento {Attempt}/{MaxAttempts}). Reintentando...", attempt, maxAttempts);
        }
        catch (Exception ex) when (attempt < maxAttempts && ex is not OperationCanceledException)
        {
            app.Logger.LogWarning("No se pudo conectar a la BD de desarrollo (intento {Attempt}/{MaxAttempts}): {Message}. Reintentando...", attempt, maxAttempts, ex.Message);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            app.Logger.LogWarning("No se pudo verificar la BD de desarrollo ({Message}). Continuamos sin bloquear el arranque.", ex.Message);
            break;
        }

        await Task.Delay(TimeSpan.FromSeconds(2));
    }
}

static async Task EnsureLocalPostgresAsync(WebApplication app)
{
    var composePath = FindComposeFile(app.Environment.ContentRootPath);
    if (composePath is null)
    {
        app.Logger.LogWarning("No se encontro ops/docker-compose.yml; se omite arranque automatico de PostgreSQL.");
        return;
    }

    var startInfo = new System.Diagnostics.ProcessStartInfo
    {
        FileName = "docker",
        Arguments = $"compose -f \"{composePath}\" up -d postgres",
        RedirectStandardOutput = true,
        RedirectStandardError = true,
        UseShellExecute = false,
        CreateNoWindow = true,
    };

    using var process = System.Diagnostics.Process.Start(startInfo);
    if (process is null)
    {
        app.Logger.LogWarning("No se pudo iniciar Docker para levantar PostgreSQL.");
        return;
    }

    await process.WaitForExitAsync();
    if (process.ExitCode != 0)
    {
        var error = await process.StandardError.ReadToEndAsync();
        app.Logger.LogWarning("No se pudo levantar PostgreSQL con Docker Compose. {Error}", error);
        return;
    }

    app.Logger.LogInformation("PostgreSQL (docker compose) verificado/levantado.");
}

static string? FindComposeFile(string startPath)
{
    var current = new DirectoryInfo(startPath);
    while (current is not null)
    {
        var candidate = Path.Combine(current.FullName, "ops", "docker-compose.yml");
        if (File.Exists(candidate))
        {
            return candidate;
        }

        current = current.Parent;
    }

    return null;
}

app.Run();

return 0;

public partial class Program;
