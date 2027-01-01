using Microsoft.EntityFrameworkCore;
using Stockma.Application.Identity;
using Stockma.Application.Platform.Dashboard;
using Stockma.Application.Platform.Tenants;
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
        var normalizedAdminRole = TenantRoles.TenantAdmin.ToUpperInvariant();

        return await context.Tenants
            .AsNoTracking()
            .Where(t => t.CreatedAt >= createdSinceUtc)
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new RecentTenantDto(
                t.Id,
                t.Name,
                t.Plan,
                t.Status,
                t.BusinessType,
                new PlatformTenantDetailsDto(
                    t.City,
                    t.ContactPhone,
                    null,
                    context.Users.IgnoreQueryFilters()
                        .Where(u => u.TenantId == t.Id &&
                                    context.UserRoles.Any(ur =>
                                        ur.UserId == u.Id &&
                                        context.Roles.Any(r => r.Id == ur.RoleId && r.NormalizedName == normalizedAdminRole)))
                        .OrderBy(u => u.Email)
                        .Select(u => u.Email)
                        .FirstOrDefault(),
                    context.Users.IgnoreQueryFilters().Count(u => u.TenantId == t.Id),
                    0m,
                    t.CreatedAt,
                    t.UpdatedAt,
                    t.LastActivityAt)))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<PlatformDashboardActivityDto>> GetRecentActivityAsync(int take, CancellationToken cancellationToken = default)
    {
        return await context.PlatformActivityEvents
            .AsNoTracking()
            .OrderByDescending(x => x.OccurredAt)
            .Take(take)
            .Select(x => new PlatformDashboardActivityDto(
                x.Id,
                x.Action,
                x.Detail,
                x.TenantName,
                x.OccurredAt,
                x.ActorName,
                x.Icon))
            .ToListAsync(cancellationToken);
    }
}
