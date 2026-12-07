using MediatR;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Identity.Queries;

public sealed record GetPlatformOwnerProfileQuery(Guid UserId) : IRequest<PlatformOwnerProfileDto>;

public sealed record PlatformOwnerProfileDto(Guid UserId, Guid TenantId, string Email, string DisplayName, string Role, string? PhoneNumber);

public sealed class GetPlatformOwnerProfileQueryHandler(IUserAccounts userAccounts)
    : IRequestHandler<GetPlatformOwnerProfileQuery, PlatformOwnerProfileDto>
{
    public async Task<PlatformOwnerProfileDto> Handle(GetPlatformOwnerProfileQuery request, CancellationToken cancellationToken)
    {
        var profile = await userAccounts.GetUserProfileAsync(request.UserId, cancellationToken)
            ?? throw new UserNotFoundException(request.UserId);

        var role = profile.Roles.Contains(PlatformRoles.PlatformOwner)
            ? PlatformRoles.PlatformOwner
            : profile.Roles.FirstOrDefault() ?? string.Empty;

        return new PlatformOwnerProfileDto(profile.UserId, profile.TenantId, profile.Email, profile.DisplayName, role, profile.PhoneNumber);
    }
}
