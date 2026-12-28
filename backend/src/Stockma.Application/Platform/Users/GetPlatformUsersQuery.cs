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

        var search = PlatformSearch.Normalize(request.Search);

        var (page, pageSize) = PlatformPaging.Normalize(request.Page, request.PageSize, DefaultPageSize, MaxPageSize);

        var filter = new PlatformUsersFilter(request.TenantId, search, page, pageSize);
        return reader.GetUsersAsync(filter, cancellationToken);
    }
}
