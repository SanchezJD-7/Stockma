using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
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

app.MapControllers();

app.MapGet(
        "/health",
        async (Stockma.Infrastructure.Persistence.StockmaDbContext db, CancellationToken cancellationToken) =>
        {
            var canConnect = await db.Database.CanConnectAsync(cancellationToken);
            return canConnect
                ? Results.Ok(new { status = "healthy", utc = DateTimeOffset.UtcNow })
                : Results.Json(new { status = "unhealthy", utc = DateTimeOffset.UtcNow }, statusCode: StatusCodes.Status503ServiceUnavailable);
        })
    .AllowAnonymous();

app.Run();

return 0;

public partial class Program;
