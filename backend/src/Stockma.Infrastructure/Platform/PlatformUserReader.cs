using Microsoft.EntityFrameworkCore;
using Stockma.Application.Common;
using Stockma.Application.Platform;
using Stockma.Application.Platform.Users;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformUserReader(StockmaDbContext context, ITenantContext tenantContext) : IPlatformUserReader
{
    private const int DefaultPageSize = 12;
    private const int MaxPageSize = 12;

    public async Task<PlatformUsersResult> GetUsersAsync(PlatformUsersFilter filter, CancellationToken cancellationToken = default)
    {
        var page = filter.Page < 1 ? 1 : filter.Page;
        var pageSize = filter.PageSize is < 1 or > MaxPageSize ? DefaultPageSize : filter.PageSize;

        return await WithTenantAsync(filter.TenantId, async () =>
        {
            IQueryable<Identity.ApplicationUser> baseQuery = context.Users
                .AsNoTracking()
                .IgnoreQueryFilters()
                .Where(u => u.TenantId == filter.TenantId);

            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var pattern = $"%{EscapeLike(filter.Search)}%";
                baseQuery = baseQuery.Where(u =>
                    EF.Functions.ILike(u.DisplayName, pattern) ||
                    (u.Email != null && EF.Functions.ILike(u.Email, pattern)));
            }

            var totalItems = await baseQuery.CountAsync(cancellationToken);
            var totalPages = totalItems == 0 ? 0 : (int)Math.Ceiling(totalItems / (double)pageSize);
            if (totalPages > 0 && page > totalPages)
            {
                page = totalPages;
            }

            var items = await baseQuery
                .OrderBy(u => u.DisplayName)
                .ThenBy(u => u.Email)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(u => new PlatformUserListItemDto(
                    u.Id,
                    u.TenantId,
                    u.DisplayName != "" ? u.DisplayName : (u.Email ?? string.Empty),
                    u.Email ?? string.Empty,
                    context.UserRoles
                        .Where(ur => ur.UserId == u.Id)
                        .Join(context.Roles, ur => ur.RoleId, r => r.Id, (ur, r) => r.Name)
                        .OrderBy(name => name)
                        .FirstOrDefault() ?? "Member",
                    u.Status,
                    u.LastAccessAt,
                    u.CreatedAt,
                    u.SuspendedAt))
                .ToListAsync(cancellationToken);

            return new PlatformUsersResult(
                items,
                new PlatformPaginationDto(page, pageSize, totalItems, totalPages));
        });
    }

    public async Task<PlatformUserStatusHistoryResult?> GetUserStatusHistoryAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken = default)
    {
        return await WithTenantAsync(tenantId, async () =>
        {
            var exists = await context.Users.AsNoTracking().IgnoreQueryFilters().AnyAsync(u => u.Id == userId && u.TenantId == tenantId, cancellationToken);
            if (!exists)
            {
                return null;
            }

            var items = await context.UserStatusHistory
                .AsNoTracking()
                .IgnoreQueryFilters()
                .Where(x => x.UserId == userId && x.TenantId == tenantId)
                .OrderByDescending(x => x.OccurredAt)
                .Select(x => new PlatformUserStatusHistoryItemDto(
                    x.FromStatus,
                    x.ToStatus,
                    x.OccurredAt,
                    x.Reason,
                    x.ActorName))
                .ToListAsync(cancellationToken);

            return new PlatformUserStatusHistoryResult(userId, items);
        });
    }

    private async Task<T> WithTenantAsync<T>(Guid tenantId, Func<Task<T>> action)
    {
        var previousTenant = tenantContext.TenantId;
        tenantContext.Set(tenantId);
        try
        {
            await context.Database.OpenConnectionAsync();
            try
            {
                await context.Database.ExecuteSqlRawAsync("SELECT set_config('app.tenant', {0}, false);", tenantId.ToString());
                return await action();
            }
            finally
            {
                var restore = previousTenant == Guid.Empty ? string.Empty : previousTenant.ToString();
                await context.Database.ExecuteSqlRawAsync("SELECT set_config('app.tenant', {0}, false);", restore);
            }
        }
        finally
        {
            tenantContext.Set(previousTenant);
        }
    }

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\", StringComparison.Ordinal)
             .Replace("%", "\\%", StringComparison.Ordinal)
             .Replace("_", "\\_", StringComparison.Ordinal);
}
