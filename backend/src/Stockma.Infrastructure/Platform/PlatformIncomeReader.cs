using Microsoft.EntityFrameworkCore;
using Stockma.Application.Platform;
using Stockma.Application.Platform.Income;
using Stockma.Domain.Enums;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformIncomeReader(StockmaDbContext context) : IPlatformIncomeReader
{
    private const int DefaultPageSize = 10;

    public async Task<PlatformIncomeResult> GetIncomeAsync(PlatformIncomeFilter filter, CancellationToken cancellationToken = default)
    {
        var page = filter.Page < 1 ? 1 : filter.Page;
        var pageSize = filter.PageSize is < 1 or > DefaultPageSize ? DefaultPageSize : filter.PageSize;

        var filteredPayments = BuildFilteredPayments(filter);

        var statusGroups = await filteredPayments
            .GroupBy(x => x.Status)
            .Select(g => new { Status = g.Key, Count = g.Count(), AmountCop = g.Sum(x => x.AmountCop) })
            .ToListAsync(cancellationToken);

        var totalItems = statusGroups.Sum(x => x.Count);
        var totalPages = totalItems == 0 ? 0 : (int)Math.Ceiling(totalItems / (double)pageSize);
        if (totalPages > 0 && page > totalPages)
        {
            page = totalPages;
        }

        var completed = statusGroups.SingleOrDefault(x => x.Status == PlatformPaymentStatus.Completed);
        var pending = statusGroups.SingleOrDefault(x => x.Status == PlatformPaymentStatus.Pending);

        var pagedBase = filteredPayments
            .OrderByDescending(x => x.Date)
            .ThenByDescending(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize);

        var items = await ProjectRows(pagedBase).ToListAsync(cancellationToken);

        var evolution = (await filteredPayments
            .Where(x => x.Status == PlatformPaymentStatus.Completed)
            .GroupBy(x => x.Date.Date)
            .Select(g => new { Date = g.Key, AmountCop = g.Sum(x => x.AmountCop) })
            .OrderBy(x => x.Date)
            .ToListAsync(cancellationToken))
            .Select(x => new PlatformIncomeEvolutionPointDto(
                new DateTimeOffset(DateTime.SpecifyKind(x.Date, DateTimeKind.Utc), TimeSpan.Zero),
                x.AmountCop))
            .ToList();

        var byMethod = (await filteredPayments
            .Where(x => x.Status == PlatformPaymentStatus.Completed)
            .GroupBy(x => x.Method)
            .Select(g => new { Method = g.Key, AmountCop = g.Sum(x => x.AmountCop) })
            .Where(x => x.AmountCop > 0)
            .OrderBy(x => x.Method)
            .ToListAsync(cancellationToken))
            .Select(x => new PlatformIncomeMethodPointDto(x.Method.ToString(), x.AmountCop))
            .ToList();

        var byStatus = statusGroups
            .OrderBy(x => x.Status)
            .Select(x => new PlatformIncomeStatusPointDto(x.Status.ToString(), x.Count))
            .ToList();

        return new PlatformIncomeResult(
            new PlatformIncomeSummaryDto(
                TotalReceivedCop: completed?.AmountCop ?? 0,
                CompletedCount: completed?.Count ?? 0,
                PendingAmountCop: pending?.AmountCop ?? 0,
                PendingCount: pending?.Count ?? 0,
                MovementCount: totalItems),
            items,
            new PlatformIncomeChartsDto(evolution, byMethod, byStatus),
            new PlatformPaginationDto(page, pageSize, totalItems, totalPages));
    }

    public async Task<IReadOnlyList<PlatformIncomeItemDto>> GetIncomeExportRowsAsync(
        PlatformIncomeFilter filter,
        CancellationToken cancellationToken = default)
    {
        var filteredPayments = BuildFilteredPayments(filter);

        var ordered = filteredPayments
            .OrderByDescending(x => x.Date)
            .ThenByDescending(x => x.Id);

        return await ProjectRows(ordered).ToListAsync(cancellationToken);
    }

    private IQueryable<Stockma.Domain.Entities.PlatformPayment> BuildFilteredPayments(PlatformIncomeFilter filter)
    {
        var payments = context.PlatformPayments.IgnoreQueryFilters().AsNoTracking();

        if (filter.Statuses.Count > 0)
        {
            payments = payments.Where(x => filter.Statuses.Contains(x.Status));
        }

        if (filter.Methods.Count > 0)
        {
            payments = payments.Where(x => filter.Methods.Contains(x.Method));
        }

        if (filter.From.HasValue)
        {
            payments = payments.Where(x => x.Date >= filter.From.Value);
        }

        if (filter.To.HasValue)
        {
            payments = payments.Where(x => x.Date <= filter.To.Value);
        }

        if (string.IsNullOrWhiteSpace(filter.Search))
        {
            return payments;
        }

        var pattern = $"%{EscapeLike(filter.Search)}%";
        return payments.Where(payment =>
            EF.Functions.ILike(payment.Reference, pattern) ||
            context.Tenants.AsNoTracking().Any(tenant =>
                tenant.Id == payment.TenantId && EF.Functions.ILike(tenant.Name, pattern)));
    }

    private IQueryable<PlatformIncomeItemDto> ProjectRows(IQueryable<Stockma.Domain.Entities.PlatformPayment> payments)
        => from payment in payments
           join tenant in context.Tenants.AsNoTracking() on payment.TenantId equals tenant.Id
           select new PlatformIncomeItemDto(
               payment.Id,
               payment.TenantId,
               tenant.Name,
               payment.Date,
               payment.Concept,
               payment.Method,
               payment.Brand,
               payment.MaskedAccount,
               payment.Reference,
               payment.AmountCop,
               payment.Status);

    private static string EscapeLike(string value) =>
        value.Replace(@"\", @"\\", StringComparison.Ordinal)
             .Replace("%", @"\%", StringComparison.Ordinal)
             .Replace("_", @"\_", StringComparison.Ordinal);
}
