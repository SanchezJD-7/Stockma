using MediatR;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Identity.Commands;

public sealed record ResetUserPasswordCommand(Guid UserId, string NewPassword) : IRequest<ResetUserPasswordResult>;

public sealed record ResetUserPasswordResult(Guid UserId);

public sealed class ResetUserPasswordCommandHandler(
    IUserAccounts accounts,
    IDeviceOtpService deviceOtps,
    IRefreshTokens refreshTokens,
    TimeProvider timeProvider) : IRequestHandler<ResetUserPasswordCommand, ResetUserPasswordResult>
{
    public async Task<ResetUserPasswordResult> Handle(ResetUserPasswordCommand command, CancellationToken cancellationToken)
    {
        if (await accounts.IsInRoleAsync(command.UserId, PlatformRoles.PlatformOwner, cancellationToken))
        {
            throw new ValidationFailedException(
                "No se puede resetear la contraseña de una cuenta con rol de plataforma por esta vía.");
        }

        await refreshTokens.RevokeAllForUserAsync(command.UserId, timeProvider.GetUtcNow(), cancellationToken);
        await deviceOtps.InvalidateAllForUserAsync(command.UserId, timeProvider.GetUtcNow(), cancellationToken);
        await accounts.SetPasswordAsync(command.UserId, command.NewPassword, cancellationToken);

        return new ResetUserPasswordResult(command.UserId);
    }
}
