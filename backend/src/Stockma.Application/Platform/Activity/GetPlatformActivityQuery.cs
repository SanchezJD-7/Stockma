using MediatR;

namespace Stockma.Application.Platform.Activity;

public sealed record GetPlatformActivityQuery(
    string? Search = null,
    DateTimeOffset? DateFrom = null,
    DateTimeOffset? DateTo = null,
    int Page = 1,
    int PageSize = 12) : IRequest<PlatformActivityResult>;

public sealed class GetPlatformActivityQueryHandler(IPlatformActivityReader reader)
    : IRequestHandler<GetPlatformActivityQuery, PlatformActivityResult>
{
    private const int DefaultPageSize = 12;
    private const int MaxPageSize = 12;

    public Task<PlatformActivityResult> Handle(GetPlatformActivityQuery request, CancellationToken cancellationToken)
    {
        var search = Normalize(request.Search);
        if (search is not null && search.Length < 3)
        {
            search = null;
        }

        var page = request.Page < 1 ? 1 : request.Page;
        var pageSize = request.PageSize is < 1 or > MaxPageSize ? DefaultPageSize : request.PageSize;

        DateTimeOffset? from = request.DateFrom;
        DateTimeOffset? to = request.DateTo;
        if (!from.HasValue || !to.HasValue)
        {
            from = null;
            to = null;
        }

        var filter = new PlatformActivityFilter(search, from, to, page, pageSize);
        return reader.GetActivityAsync(filter, cancellationToken);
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
