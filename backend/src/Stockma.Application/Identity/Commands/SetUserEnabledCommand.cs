using MediatR;
using Stockma.Application.Common;
using Stockma.Application.Platform.Activity;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Identity.Commands;

public sealed record SetUserEnabledCommand(Guid UserId, bool Enabled) : IRequest<SetUserEnabledResult>;

public sealed record SetUserEnabledResult(Guid UserId, bool Enabled);

public sealed class SetUserEnabledCommandHandler(
    IUserAccounts accounts,
    IRefreshTokens refreshTokens,
    ITrustedDevices trustedDevices,
    ITenantContext tenantContext,
    IPlatformActivityRecorder activityRecorder,
    TimeProvider timeProvider) : IRequestHandler<SetUserEnabledCommand, SetUserEnabledResult>
{
    public async Task<SetUserEnabledResult> Handle(SetUserEnabledCommand command, CancellationToken cancellationToken)
    {
        if (await accounts.IsInRoleAsync(command.UserId, PlatformRoles.PlatformOwner, cancellationToken))
        {
            throw new ValidationFailedException(
                "No se puede modificar el estado de una cuenta con rol de plataforma por esta vía.");
        }

        var role = await accounts.GetRoleAsync(command.UserId, cancellationToken);

        if (!command.Enabled)
        {
            if (role == TenantRoles.TenantAdmin
                && await accounts.CountOtherTenantAdminsAsync(command.UserId, cancellationToken) == 0)
            {
                throw new ValidationFailedException(
                    "No se puede deshabilitar al último TenantAdmin del tenant: quedaría sin quien administre.");
            }

            await trustedDevices.RevokeAsync(command.UserId, null, cancellationToken);
            await refreshTokens.RevokeAllForUserAsync(command.UserId, timeProvider.GetUtcNow(), cancellationToken);
        }

        await accounts.SetAccountEnabledAsync(command.UserId, command.Enabled, cancellationToken);

        await activityRecorder.RecordAsync(
            new PlatformActivityRecord(
                tenantContext.TenantId,
                command.Enabled ? "Usuario habilitado" : "Usuario deshabilitado",
                command.Enabled
                    ? "Se habilitó el acceso de un usuario del tenant."
                    : "Se deshabilitó el acceso de un usuario del tenant.",
                "Administrador",
                command.Enabled ? "person" : "person_off",
                timeProvider.GetUtcNow()),
            cancellationToken);

        return new SetUserEnabledResult(command.UserId, command.Enabled);
    }
}