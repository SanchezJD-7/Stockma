using Microsoft.EntityFrameworkCore;
using Stockma.Application.Platform;
using Stockma.Application.Platform.Activity;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformActivityReader(StockmaDbContext context) : IPlatformActivityReader
{
    private const int DefaultPageSize = 12;
    private const int MaxPageSize = 12;

    public async Task<PlatformActivityResult> GetActivityAsync(PlatformActivityFilter filter, CancellationToken cancellationToken = default)
    {
        var page = filter.Page < 1 ? 1 : filter.Page;
        var pageSize = filter.PageSize is < 1 or > MaxPageSize ? DefaultPageSize : filter.PageSize;

        IQueryable<Domain.Entities.PlatformActivityEvent> query = context.PlatformActivityEvents
            .AsNoTracking()
            .IgnoreQueryFilters();

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var pattern = $"%{EscapeLike(filter.Search)}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Action, pattern) ||
                EF.Functions.ILike(x.TenantName, pattern));
        }

        if (filter.DateFrom.HasValue && filter.DateTo.HasValue)
        {
            query = query.Where(x => x.OccurredAt >= filter.DateFrom.Value && x.OccurredAt <= filter.DateTo.Value);
        }

        var totalItems = await query.CountAsync(cancellationToken);
        var totalPages = totalItems == 0 ? 0 : (int)Math.Ceiling(totalItems / (double)pageSize);
        if (totalPages > 0 && page > totalPages)
        {
            page = totalPages;
        }

        var items = await query
            .OrderByDescending(x => x.OccurredAt)
            .ThenByDescending(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new PlatformActivityItemDto(
                x.Id,
                x.TenantId,
                x.TenantName,
                x.Action,
                x.Detail,
                x.ActorName,
                x.Icon,
                x.OccurredAt))
            .ToListAsync(cancellationToken);

        return new PlatformActivityResult(
            items,
            new PlatformPaginationDto(page, pageSize, totalItems, totalPages));
    }

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\", StringComparison.Ordinal)
            .Replace("%", "\\%", StringComparison.Ordinal)
            .Replace("_", "\\_", StringComparison.Ordinal);
}
