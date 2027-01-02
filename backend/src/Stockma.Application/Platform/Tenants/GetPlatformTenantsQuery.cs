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
        var search = PlatformSearch.Normalize(request.Search);

        var (page, pageSize) = PlatformPaging.Normalize(request.Page, request.PageSize, DefaultPageSize, DefaultPageSize);
        var filter = new PlatformTenantsFilter(
            Search: search,
            Sort: PlatformSearch.Normalize(request.Sort, minLength: 1),
            BusinessTypes: PlatformSearch.NormalizeList(request.BusinessTypes),
            Statuses: request.Statuses?.Distinct().ToArray() ?? [],
            Plans: PlatformSearch.NormalizeList(request.Plans),
            From: request.From,
            To: request.To,
            Page: page,
            PageSize: pageSize);

        return reader.GetTenantsAsync(filter, cancellationToken);
    }
}
