using MediatR;
using Microsoft.Extensions.Logging;
using Stockma.Application.Common;
using Stockma.Application.Tenants;
using Stockma.Domain.Exceptions;
using Stockma.Domain.ValueObjects;

namespace Stockma.Application.Identity.Commands;

public sealed record LoginCommand(
    string Email,
    string Password,
    string? DeviceId) : IRequest<LoginResult>;

public sealed class LoginCommandHandler(
    IUserAccounts accounts,
    ITrustedDevices trustedDevices,
    IDeviceOtpService deviceOtps,
    IJwtTokenService tokens,
    IRefreshTokenService sessions,
    ITenantContext tenantContext,
    ITenantSettingsProvider tenantSettings,
    ILogger<LoginCommandHandler> logger) : IRequestHandler<LoginCommand, LoginResult>
{
    public async Task<LoginResult> Handle(LoginCommand command, CancellationToken cancellationToken)
    {
        var deviceId = DeviceIdentifier.Parse(command.DeviceId);

        var identity = await accounts.VerifyCredentialsAsync(command.Email, command.Password, cancellationToken)
            ?? throw new InvalidCredentialsException();

        tenantContext.Set(identity.TenantId);

        if (identity.Roles.Contains(PlatformRoles.PlatformOwner))
        {
            logger.LogInformation(
                "Platform owner login bypassed second factor. UserId={UserId} TenantId={TenantId}",
                identity.UserId,
                identity.TenantId);
            return await IssueTokensAsync(identity, deviceId, cancellationToken);
        }

        if (!await tenantSettings.RequireSecondFactorAsync(cancellationToken))
        {
            return await IssueTokensAsync(identity, deviceId, cancellationToken);
        }

        if (await trustedDevices.IsTrustedAsync(identity.UserId, deviceId, cancellationToken))
        {
            return await IssueTokensAsync(identity, deviceId, cancellationToken);
        }

        await deviceOtps.IssueAsync(identity.UserId, deviceId, cancellationToken);

        return LoginResult.NeedsDeviceConfirmation();
    }

    private async Task<LoginResult> IssueTokensAsync(
        LoginIdentity identity,
        string deviceId,
        CancellationToken cancellationToken)
    {
        var refreshToken = await sessions.IssueNewFamilyAsync(
            identity.TenantId,
            identity.UserId,
            deviceId,
            cancellationToken);
        var token = tokens.Create(identity.UserId, identity.TenantId, refreshToken.FamilyId, identity.Roles);
        var sessionIdleTimeoutMinutes = await tenantSettings.GetSessionIdleTimeoutMinutesAsync(cancellationToken);

        return LoginResult.Issued(token, refreshToken.PlainToken, sessionIdleTimeoutMinutes * 60);
    }
}
