using MediatR;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Platform.Users;

public sealed record GetPlatformUsersQuery(Guid TenantId,string? Search = null,int Page = 1,int PageSize = 12) : IRequest<PlatformUsersResult>;

public sealed class GetPlatformUsersQueryHandler(IPlatformUserReader reader): IRequestHandler<GetPlatformUsersQuery, PlatformUsersResult>
{
    private const int DefaultPageSize = 12;
    private const int MaxPageSize = 12;

    public Task<PlatformUsersResult> Handle(GetPlatformUsersQuery request, CancellationToken cancellationToken)
    {
        if (request.TenantId == Guid.Empty)
        {
            throw new ValidationFailedException("El tenantId es obligatorio");
        }

        var search = Normalize(request.Search);
        if (search is not null && search.Length < 3)
        {
            search = null;
        }

        var page = request.Page < 1 ? 1 : request.Page;
        var pageSize = request.PageSize is < 1 or > MaxPageSize ? DefaultPageSize : request.PageSize;

        var filter = new PlatformUsersFilter(request.TenantId, search, page, pageSize);
        return reader.GetUsersAsync(filter, cancellationToken);
    }

    private static string? Normalize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null; 

        return value.Trim();
    }
}
