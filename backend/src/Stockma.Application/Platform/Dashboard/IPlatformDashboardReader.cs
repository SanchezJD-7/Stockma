namespace Stockma.Application.Platform.Dashboard;

public interface IPlatformDashboardReader
{
    Task<TenantSummaryDto> GetTenantSummaryAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<RecentTenantDto>> GetRecentTenantsAsync(DateTimeOffset createdSinceUtc, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PlatformDashboardActivityDto>> GetRecentActivityAsync(int take, CancellationToken cancellationToken = default);
}
