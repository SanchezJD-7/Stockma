using MediatR;
using Stockma.Application.Identity;
using Stockma.Application.Tenants;
using Stockma.Domain.ValueObjects;

namespace Stockma.Application.Identity.Commands;

public sealed record RefreshCommand(string DeviceId) : IRequest<RefreshResult>
{
    public string? RefreshToken { get; set; }
}

public sealed record RefreshResult(string AccessToken, int ExpiresIn, string RefreshToken, int SessionIdleTimeoutSeconds);

public sealed class RefreshCommandHandler(
    IRefreshTokenService sessions,
    IJwtTokenService tokens,
    ITenantSettingsProvider tenantSettings) : IRequestHandler<RefreshCommand, RefreshResult>
{
    public async Task<RefreshResult> Handle(RefreshCommand command, CancellationToken cancellationToken)
    {
        var deviceId = DeviceIdentifier.Parse(command.DeviceId);

        var session = await sessions.RotateAsync(command.RefreshToken ?? string.Empty, deviceId, cancellationToken);

        var token = tokens.Create(session.UserId, session.TenantId, session.FamilyId, session.Roles);
        var sessionIdleTimeoutMinutes = await tenantSettings.GetSessionIdleTimeoutMinutesAsync(cancellationToken);

        return new RefreshResult(token.Value, token.ExpiresInSeconds, session.PlainToken, sessionIdleTimeoutMinutes * 60);
    }
}
