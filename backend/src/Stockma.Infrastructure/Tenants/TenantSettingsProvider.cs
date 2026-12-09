using Microsoft.EntityFrameworkCore;
using Stockma.Application.Tenants;
using Stockma.Domain.Entities;
using Stockma.Domain.ValueObjects;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Infrastructure.Tenants;

public sealed class TenantSettingsProvider(StockmaDbContext context) : ITenantSettingsProvider
{
    private TenantSettings? _cached;
    private bool _loaded;

    private async Task<TenantSettings?> GetSettingsAsync(CancellationToken cancellationToken)
    {
        if (_loaded) return _cached;
        _cached = await context.TenantSettings.AsNoTracking().FirstOrDefaultAsync(cancellationToken);
        _loaded = true;

        return _cached;
    }

    public async Task<ExpiryThresholds> GetExpiryThresholdsAsync(
        CancellationToken cancellationToken = default)
    {
        var settings = await GetSettingsAsync(cancellationToken);
        return settings?.Thresholds ?? ExpiryThresholds.Default();
    }

    public async Task<TenantBranding?> GetBrandingAsync(
        CancellationToken cancellationToken = default)
    {
        var settings = await GetSettingsAsync(cancellationToken);
        return settings?.Branding;
    }

    public async Task<bool> RequireSecondFactorAsync(CancellationToken cancellationToken = default)
    {
        var settings = await GetSettingsAsync(cancellationToken);
        return settings?.RequireSecondFactor ?? TenantSettings.DefaultRequireSecondFactor;
    }

    public async Task<string?> GetCountryCodeAsync(CancellationToken cancellationToken = default)
    {
        var settings = await GetSettingsAsync(cancellationToken);
        return settings?.CountryCode;
    }

    public async Task<int> GetSessionIdleTimeoutMinutesAsync(CancellationToken cancellationToken = default)
    {
        var settings = await GetSettingsAsync(cancellationToken);
        return settings?.SessionIdleTimeoutMinutes ?? TenantSettings.DefaultSessionIdleTimeoutMinutes;
    }
}
