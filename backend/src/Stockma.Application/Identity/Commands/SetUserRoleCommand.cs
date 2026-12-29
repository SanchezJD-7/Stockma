using MediatR;
using Stockma.Application.Common;
using Stockma.Application.Platform.Activity;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Identity.Commands;

public sealed record SetUserRoleCommand(Guid UserId, string Role) : IRequest<SetUserRoleResult>;

public sealed record SetUserRoleResult(Guid UserId, string Role);

public sealed class SetUserRoleCommandHandler(
    IUserAccounts accounts,
    IRefreshTokens refreshTokens,
    ITrustedDevices trustedDevices,
    ITenantContext tenantContext,
    IPlatformActivityRecorder activityRecorder,
    TimeProvider timeProvider) : IRequestHandler<SetUserRoleCommand, SetUserRoleResult>
{
    public async Task<SetUserRoleResult> Handle(SetUserRoleCommand command,CancellationToken cancellationToken)
    {
        var role = command.Role?.Trim() ?? string.Empty;

        if (!TenantRoles.IsKnown(role))
        {
            throw new ValidationFailedException($"'{command.Role}' no es un rol de tenant. Valores admitidos: {string.Join(", ", TenantRoles.All)}.");
        }

        if (await accounts.IsInRoleAsync(command.UserId, PlatformRoles.PlatformOwner, cancellationToken))
        {
            throw new ValidationFailedException(
                "No se puede modificar el rol de una cuenta con rol de plataforma por esta vía.");
        }

        var currentRole = await accounts.GetRoleAsync(command.UserId, cancellationToken);

        if (currentRole == role)
        {
            return new SetUserRoleResult(command.UserId, role);
        }

        var demoting = currentRole == TenantRoles.TenantAdmin && role == TenantRoles.Member;

        if (demoting)
        {
            if (await accounts.CountOtherTenantAdminsAsync(command.UserId, cancellationToken) == 0)
            {
                throw new ValidationFailedException(
                    "No se puede degradar al último TenantAdmin del tenant: quedaría sin quien administre.");
            }

            await refreshTokens.RevokeAllForUserAsync(command.UserId, timeProvider.GetUtcNow(), cancellationToken);
            await trustedDevices.RevokeAsync(command.UserId, null, cancellationToken);
        }

        await accounts.SetRoleAsync(command.UserId, role, cancellationToken);

        await activityRecorder.RecordAsync(
            new PlatformActivityRecord(
                tenantContext.TenantId,
                "Rol de usuario actualizado",
                $"Se actualizó el rol de un usuario a {role}.",
                "Administrador",
                "manage_accounts",
                timeProvider.GetUtcNow()),
            cancellationToken);

        return new SetUserRoleResult(command.UserId, role);
    }
}