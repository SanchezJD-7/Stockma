namespace Stockma.Application.Identity;

public interface IJwtTokenService
{
    AccessToken Create(Guid userId, Guid tenantId, Guid sessionId, IReadOnlyCollection<string> roles);
}

public sealed record AccessToken(string Value, int ExpiresInSeconds);
