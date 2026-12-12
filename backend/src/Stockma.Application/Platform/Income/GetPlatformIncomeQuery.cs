using MediatR;
using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Income;

public sealed record GetPlatformIncomeQuery(
    string? Search = null,
    IReadOnlyList<PlatformPaymentStatus>? Statuses = null,
    IReadOnlyList<PlatformPaymentMethod>? Methods = null,
    string? Period = null,
    DateTimeOffset? From = null,
    DateTimeOffset? To = null,
    int Page = 1,
    int PageSize = 10) : IRequest<PlatformIncomeResult>;

public sealed class GetPlatformIncomeQueryHandler(IPlatformIncomeReader reader, TimeProvider timeProvider) : IRequestHandler<GetPlatformIncomeQuery, PlatformIncomeResult>
{
    public Task<PlatformIncomeResult> Handle(GetPlatformIncomeQuery request, CancellationToken cancellationToken)
    {
        var filter = PlatformIncomeFilterFactory.Create(
            search: request.Search,
            statuses: request.Statuses,
            methods: request.Methods,
            period: request.Period,
            from: request.From,
            to: request.To,
            page: request.Page,
            pageSize: request.PageSize,
            timeProvider: timeProvider);

        return reader.GetIncomeAsync(filter, cancellationToken);
    }
}

public static class PlatformIncomeFilterFactory
{
    private const int DefaultPageSize = 10;

    private static readonly HashSet<string> SupportedPeriods = ["all", "last_week", "last_month", "last_3_months", "last_6_months"];

    public static PlatformIncomeFilter Create(
        string? search,
        IReadOnlyList<PlatformPaymentStatus>? statuses,
        IReadOnlyList<PlatformPaymentMethod>? methods,
        string? period,
        DateTimeOffset? from,
        DateTimeOffset? to,
        int page,
        int pageSize,
        TimeProvider timeProvider,
        bool paginate = true)
    {
        var normalizedSearch = Normalize(search);
        if (normalizedSearch is not null && normalizedSearch.Length < 3)
        {
            normalizedSearch = null;
        }

        var normalizedPeriod = NormalizePeriod(period);
        var (resolvedFrom, resolvedTo) = ResolveRange(normalizedPeriod, from, to, timeProvider);

        var safePage = paginate ? (page < 1 ? 1 : page) : 1;
        var safePageSize = paginate ? (pageSize is < 1 or > DefaultPageSize ? DefaultPageSize : pageSize) : int.MaxValue;

        return new PlatformIncomeFilter(
            Search: normalizedSearch,
            Statuses: statuses?.Distinct().ToArray() ?? [],
            Methods: methods?.Distinct().ToArray() ?? [],
            Period: normalizedPeriod,
            From: resolvedFrom,
            To: resolvedTo,
            Page: safePage,
            PageSize: safePageSize);
    }

    private static (DateTimeOffset? From, DateTimeOffset? To) ResolveRange(string period, DateTimeOffset? from, DateTimeOffset? to, TimeProvider timeProvider)
    {
        if (from.HasValue || to.HasValue)
        {
            return (from, to);
        }

        var now = timeProvider.GetUtcNow();
        return period switch
        {
            "last_week" => (now.AddDays(-7), now),
            "last_month" => (now.AddMonths(-1), now),
            "last_3_months" => (now.AddMonths(-3), now),
            "last_6_months" => (now.AddMonths(-6), now),
            _ => (null, null)
        };
    }

    private static string NormalizePeriod(string? period)
    {
        var normalized = Normalize(period)?.ToLowerInvariant();
        if (normalized is null || !SupportedPeriods.Contains(normalized))
        {
            return "all";
        }

        return normalized;
    }

    private static string? Normalize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        return value.Trim();
    }
}
