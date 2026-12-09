using Microsoft.EntityFrameworkCore;
using Stockma.Application.Platform.Dashboard;
using Stockma.Domain.Enums;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformDashboardReader(StockmaDbContext context) : IPlatformDashboardReader
{
    public async Task<TenantSummaryDto> GetTenantSummaryAsync(CancellationToken cancellationToken = default)
    {
        var summary = await context.Tenants
            .AsNoTracking()
            .GroupBy(_ => 1)
            .Select(g => new TenantSummaryDto(
                g.Count(),
                g.Count(t => t.Status == TenantStatus.Active),
                g.Count(t => t.Status == TenantStatus.Trial),
                g.Count(t => t.Status == TenantStatus.Suspended)))
            .SingleOrDefaultAsync(cancellationToken);

        return summary ?? new TenantSummaryDto(0, 0, 0, 0);
    }

    public async Task<IReadOnlyList<RecentTenantDto>> GetRecentTenantsAsync(DateTimeOffset createdSinceUtc, CancellationToken cancellationToken = default)
    {
        return await context.Tenants
            .AsNoTracking()
            .Where(t => t.CreatedAt >= createdSinceUtc)
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new RecentTenantDto(t.Id, t.Name, t.Plan, t.Status, t.CreatedAt))
            .ToListAsync(cancellationToken);
    }
}
