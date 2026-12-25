using Microsoft.EntityFrameworkCore;
using Stockma.Application.Platform.Users;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformUserReader(StockmaDbContext context) : IPlatformUserReader
{
    private const int DefaultPageSize = 12;
    private const int MaxPageSize = 12;

    public async Task<PlatformUsersResult> GetUsersAsync(PlatformUsersFilter filter, CancellationToken cancellationToken = default)
    {
        var page = filter.Page < 1 ? 1 : filter.Page;
        var pageSize = filter.PageSize is < 1 or > MaxPageSize ? DefaultPageSize : filter.PageSize;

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
            new PlatformUsersPaginationDto(page, pageSize, totalItems, totalPages));
    }

    public async Task<PlatformUserStatusHistoryResult> GetUserStatusHistoryAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var exists = await context.Users.AsNoTracking().IgnoreQueryFilters().AnyAsync(u => u.Id == userId, cancellationToken);
        if (!exists)
        {
            return new PlatformUserStatusHistoryResult(userId, []);
        }

        var items = await context.UserStatusHistory
            .AsNoTracking()
            .IgnoreQueryFilters()
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.OccurredAt)
            .Select(x => new PlatformUserStatusHistoryItemDto(
                x.FromStatus,
                x.ToStatus,
                x.OccurredAt,
                x.Reason,
                x.ActorName))
            .ToListAsync(cancellationToken);

        return new PlatformUserStatusHistoryResult(userId, items);
    }

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\", StringComparison.Ordinal)
             .Replace("%", "\\%", StringComparison.Ordinal)
             .Replace("_", "\\_", StringComparison.Ordinal);
}
