namespace Stockma.Application.Platform.Dashboard;

public interface IPlatformDashboardReader
{
    Task<TenantSummaryDto> GetTenantSummaryAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<RecentTenantDto>> GetRecentTenantsAsync(DateTimeOffset createdSinceUtc, CancellationToken cancellationToken = default);
}
