using Microsoft.EntityFrameworkCore;
using Stockma.Application.Identity;
using Stockma.Application.Platform.Tenants;
using Stockma.Infrastructure.Identity;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformTenantDirectoryReader(StockmaDbContext context) : IPlatformTenantDirectoryReader
{
    private const int DefaultPageSize = 10;

    public async Task<PlatformTenantsResult> GetTenantsAsync(PlatformTenantsFilter filter, CancellationToken cancellationToken = default)
    {
        var page = filter.Page < 1 ? 1 : filter.Page;
        var pageSize = filter.PageSize is < 1 or > DefaultPageSize ? DefaultPageSize : filter.PageSize;

        var normalizedAdminRole = TenantRoles.TenantAdmin.ToUpperInvariant();

        IQueryable<Domain.Entities.Tenant> baseQuery = context.Tenants.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var pattern = $"%{EscapeLike(filter.Search)}%";
            baseQuery = baseQuery.Where(t =>
               EF.Functions.ILike(t.Name, pattern) ||
                context.Users.IgnoreQueryFilters().Any(u =>
                    u.TenantId == t.Id &&
                    u.Email != null &&
                    EF.Functions.ILike(u.Email, pattern) &&
                    context.UserRoles.Any(ur =>
                        ur.UserId == u.Id &&
                        context.Roles.Any(r => r.Id == ur.RoleId && r.NormalizedName == normalizedAdminRole))));
        }

        if (filter.BusinessTypes.Count > 0)
        {
            baseQuery = baseQuery.Where(t => t.BusinessType != null && filter.BusinessTypes.Contains(t.BusinessType));
        }

        if (filter.Statuses.Count > 0)
        {
            baseQuery = baseQuery.Where(t => filter.Statuses.Contains(t.Status));
        }

        if (filter.Plans.Count > 0)
        {
            baseQuery = baseQuery.Where(t => t.Plan != null && filter.Plans.Contains(t.Plan));
        }

        if (filter.From.HasValue)
        {
            baseQuery = baseQuery.Where(t => t.CreatedAt >= filter.From.Value);
        }

        if (filter.To.HasValue)
        {
            baseQuery = baseQuery.Where(t => t.CreatedAt <= filter.To.Value);
        }

        var totalItems = await baseQuery.CountAsync(cancellationToken);
        var totalPages = totalItems == 0 ? 0 : (int)Math.Ceiling(totalItems / (double)pageSize);
        if (totalPages > 0 && page > totalPages)
        {
            page = totalPages;
        }

        var orderedQuery = ApplySort(baseQuery, filter.Sort);

        var items = await orderedQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t =>
            new PlatformTenantListItemDto(t.Id, t.Name, t.Status, t.Plan, t.BusinessType,
                new PlatformTenantDetailsDto(t.City, t.ContactPhone, null,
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

        var byStatus = (await baseQuery
            .GroupBy(t => t.Status)
            .Select(g => new { Key = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken))
            .OrderBy(x => x.Key)
            .Select(x => new PlatformTenantChartPointDto(x.Key.ToString(), x.Count))
            .ToList();

        var byPlan = (await baseQuery
            .GroupBy(t => t.Plan ?? "Sin plan")
            .Select(g => new { Label = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken))
            .OrderBy(x => x.Label)
            .Select(x => new PlatformTenantChartPointDto(x.Label, x.Count))
            .ToList();

        var byBusinessType = (await baseQuery
            .GroupBy(t => t.BusinessType ?? "Sin rubro")
            .Select(g => new { Label = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken))
            .OrderBy(x => x.Label)
            .Select(x => new PlatformTenantChartPointDto(x.Label, x.Count))
            .ToList();

        return new PlatformTenantsResult(
            items,
            new PlatformTenantsPaginationDto(page, pageSize, totalItems, totalPages),
            new PlatformTenantsChartsDto(byStatus, byPlan, byBusinessType));
    }

    private static IOrderedQueryable<Domain.Entities.Tenant> ApplySort(IQueryable<Domain.Entities.Tenant> query, string? sort)
    {
        return sort?.Trim().ToLowerInvariant() switch
        {
            "name_asc" => query.OrderBy(t => t.Name).ThenByDescending(t => t.CreatedAt),
            "name_desc" => query.OrderByDescending(t => t.Name).ThenByDescending(t => t.CreatedAt),
            "created_asc" => query.OrderBy(t => t.CreatedAt),
            "last_activity_desc" => query
                .OrderBy(t => t.LastActivityAt == null ? 1 : 0)
                .ThenByDescending(t => t.LastActivityAt)
                .ThenByDescending(t => t.CreatedAt),
            _ => query.OrderByDescending(t => t.CreatedAt)
        };
    }

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\", StringComparison.Ordinal)
             .Replace("%", "\\%", StringComparison.Ordinal)
             .Replace("_", "\\_", StringComparison.Ordinal);
}
