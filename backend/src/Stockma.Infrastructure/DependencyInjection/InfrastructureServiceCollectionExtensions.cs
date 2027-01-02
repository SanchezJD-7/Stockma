using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using QuestPDF.Infrastructure;
using Stockma.Application.Common;
using Stockma.Application.Batches;
using Stockma.Application.Products;
using Stockma.Application.Tenants;
using Stockma.Infrastructure.Persistence;
using Stockma.Infrastructure.Persistence.Interceptors;
using Stockma.Infrastructure.Batches;
using Stockma.Infrastructure.Tenants;
using Stockma.Infrastructure.Products;
using Stockma.Application.Identity;
using Stockma.Application.Waitlist;
using Stockma.Application.Platform.Activity;
using Stockma.Application.Platform.Dashboard;
using Stockma.Application.Platform.Income;
using Stockma.Application.Platform.Tenants;
using Stockma.Application.Platform.Users;
using Stockma.Infrastructure.Email;
using Stockma.Infrastructure.Identity;
using Stockma.Infrastructure.Waitlist;
using Stockma.Infrastructure.Platform;

namespace Stockma.Infrastructure.DependencyInjection;

public static class InfrastructureServiceCollectionExtensions
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddOptions<DatabaseOptions>()
            .Bind(configuration.GetSection(DatabaseOptions.SectionName))
            .Validate(options => !string.IsNullOrWhiteSpace(options.Postgres), DatabaseOptions.MissingRuntimeConnectionMessage)
            .ValidateOnStart();

        services.AddScoped<ITenantContext, TenantContext>();
        services.AddScoped<TenantSessionInterceptor>();
        services.AddDbContext<StockmaDbContext>((provider, options) =>
        {
            options
                .UseNpgsql(configuration.GetConnectionString("Postgres"))
                .AddInterceptors(provider.GetRequiredService<TenantSessionInterceptor>());
        });

        services.AddScoped<IProductRepository, ProductRepository>();
        services.AddScoped<IBatchRepository, BatchRepository>();
        services.AddScoped<ITenantSettingsProvider, TenantSettingsProvider>();
        services.AddScoped<IWaitlistRepository, WaitlistRepository>();
        services.AddScoped<IPlatformDashboardReader, PlatformDashboardReader>();
        services.AddScoped<IPlatformTenantDirectoryReader, PlatformTenantDirectoryReader>();
        services.AddScoped<IPlatformIncomeReader, PlatformIncomeReader>();
        services.AddScoped<IPlatformUserReader, PlatformUserReader>();
        services.AddScoped<IPlatformActivityReader, PlatformActivityReader>();
        services.AddScoped<IPlatformActivityRecorder, PlatformActivityRecorder>();
        QuestPDF.Settings.License = LicenseType.Community;
        services.AddSingleton<IPlatformIncomePdfExporter, QuestPdfPlatformIncomePdfExporter>();
        services.AddSingleton<IEmailQueue, EmailQueue>();
        services.TryAddSingleton(TimeProvider.System);
        services.AddScoped<ISkuGenerator, SkuGenerator>();

        services.AddIdentityCore<ApplicationUser>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 12;
                options.Lockout.AllowedForNewUsers = true;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
            })
            .AddRoles<ApplicationRole>()
            .AddEntityFrameworkStores<StockmaDbContext>();

        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .ValidateOnStart();
        services.AddSingleton<IValidateOptions<JwtOptions>, JwtOptionsValidator>();
        services.AddScoped<IJwtTokenService, JwtTokenService>();

        services.Configure<OtpOptions>(configuration.GetSection(OtpOptions.SectionName));
        services.AddSingleton<IOtpGenerator, OtpGenerator>();
        services.AddScoped<IDeviceOtpService, DeviceOtpService>();
        services.AddScoped<IUserAccounts, UserAccounts>();
        services.AddScoped<ITrustedDevices, TrustedDevices>();
        services.AddScoped<ITenantAccounts, TenantAccounts>();
        services.AddScoped<IRefreshTokens, RefreshTokens>();
        services.AddScoped<IRefreshTokenService, RefreshTokenService>();

        return services;
    }

    public static IServiceCollection AddSmsSender(
        this IServiceCollection services,
        IConfiguration configuration,
        bool isDevelopment)
    {
        services
            .AddOptions<SmsOptions>()
            .Bind(configuration.GetSection(SmsOptions.SectionName))
            .Validate(options => isDevelopment || !options.IsConsole, SmsOptions.ConsoleOutsideDevelopmentMessage)
            .Validate(
                options => string.IsNullOrWhiteSpace(options.Provider) || options.IsConsole || options.IsTwilio,
                SmsOptions.UnknownProviderMessage)
            .Validate(
                options => !options.IsTwilio || !string.IsNullOrWhiteSpace(options.AccountSid),
                SmsOptions.MissingAccountSidMessage)
            .Validate(
                options => !options.IsTwilio || !string.IsNullOrWhiteSpace(options.ApiKey),
                SmsOptions.MissingApiKeyMessage)
            .Validate(options => !options.IsTwilio || options.HasWellFormedSender, SmsOptions.InvalidSenderMessage)
            .Validate(
                options => options.RetryCount is >= 0 and <= SmsOptions.MaximumRetryCount,
                SmsOptions.InvalidRetryCountMessage)
            .Validate(
                options => options.RetryDelayMs is >= 0 and <= SmsOptions.MaximumRetryDelayMs,
                SmsOptions.InvalidRetryDelayMessage)
            .ValidateOnStart();

        services.AddHttpClient<TwilioSmsSender>();

        services.AddScoped<ISmsSender>(provider =>
        {
            var options = provider.GetRequiredService<IOptions<SmsOptions>>().Value;

            if (isDevelopment && (options.IsConsole || string.IsNullOrWhiteSpace(options.Provider)))
            {
                return new ConsoleSmsSender(provider.GetRequiredService<ILogger<ConsoleSmsSender>>());
            }

            if (options.IsTwilio)
            {
                return provider.GetRequiredService<TwilioSmsSender>();
            }

            if (string.IsNullOrWhiteSpace(options.Provider))
            {
                return new DisabledSmsSender();
            }

            throw new InvalidOperationException(
                options.IsConsole
                    ? SmsOptions.ConsoleOutsideDevelopmentMessage
                    : SmsOptions.UnknownProviderMessage);
        });

        return services;
    }

    public static IServiceCollection AddBrevoEmailSender(
        this IServiceCollection services,
        IConfiguration configuration,
        bool isDevelopment)
    {
        services
            .AddOptions<EmailOptions>()
            .Bind(configuration.GetSection(EmailOptions.SectionName))
            .Validate(
                options => isDevelopment || !string.IsNullOrWhiteSpace(options.ApiKey), EmailOptions.MissingApiKeyMessage)
            .Validate(
                options => isDevelopment || options.TemplateId > 0, EmailOptions.MissingTemplateIdMessage)
            .Validate(
                options => isDevelopment || !string.IsNullOrWhiteSpace(options.FromEmail), EmailOptions.MissingFromEmailMessage)
            .ValidateOnStart();

        services.AddHttpClient<EmailSender>();
        services.AddScoped<IEmailSender>(provider => provider.GetRequiredService<EmailSender>());
        return services;
    }
}
