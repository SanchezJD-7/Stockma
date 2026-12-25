using MediatR;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Platform.Users;

public sealed record GetPlatformUserStatusHistoryQuery(Guid UserId) : IRequest<PlatformUserStatusHistoryResult?>;

public sealed class GetPlatformUserStatusHistoryQueryHandler(IPlatformUserReader reader)
    : IRequestHandler<GetPlatformUserStatusHistoryQuery, PlatformUserStatusHistoryResult?>
{
    public Task<PlatformUserStatusHistoryResult?> Handle(GetPlatformUserStatusHistoryQuery request, CancellationToken cancellationToken)
    {
        if (request.UserId == Guid.Empty)
        {
            throw new ValidationFailedException("El userId es obligatorio");
        }

        return reader.GetUserStatusHistoryAsync(request.UserId, cancellationToken);
    }
}
