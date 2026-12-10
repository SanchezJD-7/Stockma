using MediatR;
using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Tenants;

public sealed record GetPlatformTenantsQuery(
    string? Search = null,
    string? Sort = null,
    string? BusinessType = null,
    TenantStatus? Status = null,
    string? Plan = null,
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
            BusinessType: Normalize(request.BusinessType),
            Status: request.Status,
            Plan: Normalize(request.Plan),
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
}
