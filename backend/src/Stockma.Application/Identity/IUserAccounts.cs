namespace Stockma.Application.Identity;

public interface IUserAccounts
{
    Task<LoginIdentity?> VerifyCredentialsAsync(
        string email,
        string password,
        CancellationToken cancellationToken = default);

    Task<LoginIdentity?> FindByEmailAsync(string email, CancellationToken cancellationToken = default);

    Task<LoginIdentity?> FindByIdAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<Guid> CreateAsync(NewUser user, CancellationToken cancellationToken = default);

    Task SetPhoneNumberAsync(Guid userId, string phoneNumber, CancellationToken cancellationToken = default);

    Task<string> GetRoleAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<bool> IsInRoleAsync(Guid userId, string role, CancellationToken cancellationToken = default);

    Task<int> CountOtherTenantAdminsAsync(Guid userId, CancellationToken cancellationToken = default);

    Task SetRoleAsync(Guid userId, string role, CancellationToken cancellationToken = default);

    Task SetAccountEnabledAsync(Guid userId, bool enabled, CancellationToken cancellationToken = default);

    Task SetPasswordAsync(Guid userId, string newPassword, CancellationToken cancellationToken = default);

    Task<bool> EmailExistsAsync(string email, CancellationToken cancellationToken = default);

    Task<bool> TenantHasAnyUserAsync(CancellationToken cancellationToken = default);

    Task<string?> GetUserPhoneNumberAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<UserProfile?> GetUserProfileAsync(Guid userId, CancellationToken cancellationToken = default);
}

public sealed record LoginIdentity(Guid UserId, Guid TenantId, IReadOnlyList<string> Roles);

public sealed record NewUser(Guid TenantId, string Email, string Password, string PhoneNumber, string Role);

public sealed record UserProfile(
    Guid UserId,
    Guid TenantId,
    string Email,
    string DisplayName,
    IReadOnlyList<string> Roles,
    string? PhoneNumber);
