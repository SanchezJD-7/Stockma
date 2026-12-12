using MediatR;
using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Tenants;

public sealed record GetPlatformTenantsQuery(
    string? Search = null,
    string? Sort = null,
    IReadOnlyList<string>? BusinessTypes = null,
    IReadOnlyList<TenantStatus>? Statuses = null,
    IReadOnlyList<string>? Plans = null,
    DateTimeOffset? From = null,
    DateTimeOffset? To = null,
    int Page = 1,
    int PageSize = 10) : IRequest<PlatformTenantsResult>;

public sealed class GetPlatformTenantsQueryHandler(IPlatformTenantDirectoryReader reader) : IRequestHandler<GetPlatformTenantsQuery, PlatformTenantsResult>
{
    private const int DefaultPageSize = 10;

    public Task<PlatformTenantsResult> Handle(GetPlatformTenantsQuery request, CancellationToken cancellationToken)
    {
        var search = Normalize(request.Search);
        if (search is not null && search.Length < 3)
        {
            search = null;
        }

        var filter = new PlatformTenantsFilter(
            Search: search,
            Sort: Normalize(request.Sort),
            BusinessTypes: NormalizeList(request.BusinessTypes),
            Statuses: request.Statuses?.Distinct().ToArray() ?? [],
            Plans: NormalizeList(request.Plans),
            From: request.From,
            To: request.To,
            Page: request.Page < 1 ? 1 : request.Page,
            PageSize: request.PageSize is < 1 or > DefaultPageSize ? DefaultPageSize : request.PageSize);

        return reader.GetTenantsAsync(filter, cancellationToken);
    }

    private static string? Normalize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        return value.Trim();
    }

    private static IReadOnlyList<string> NormalizeList(IReadOnlyList<string>? values)
    {
        if (values is null || values.Count == 0)
        {
            return [];
        }

        return values
            .Where(v => !string.IsNullOrWhiteSpace(v))
            .Select(v => v.Trim())
            .Distinct(StringComparer.Ordinal)
            .ToArray();
    }
}
