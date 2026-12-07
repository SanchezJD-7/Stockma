namespace Stockma.Application.Identity;
public interface IRefreshTokenService
{
    Task<RefreshTokenIssue> IssueNewFamilyAsync(Guid tenantId,Guid userId,string deviceId,CancellationToken cancellationToken = default);
    Task<RefreshTokenSession> RotateAsync(string presentedToken,string deviceId,CancellationToken cancellationToken = default);
    Task RevokeFamilyAsync(string presentedToken, CancellationToken cancellationToken = default);
}

public sealed record RefreshTokenIssue(string PlainToken, Guid FamilyId);

public sealed record RefreshTokenSession(
    string PlainToken,
    Guid FamilyId,
    Guid UserId,
    Guid TenantId,
    IReadOnlyList<string> Roles);
