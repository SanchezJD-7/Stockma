using Stockma.Application.Common;
using Stockma.Application.Identity;
using Stockma.Application.Platform.Activity;
using Stockma.Application.Identity.Queries;
using Stockma.Application.Tenants;
using Stockma.Domain.Entities;
using Stockma.Domain.Exceptions;
using Stockma.Domain.ValueObjects;

namespace Stockma.Application.Tests;

public sealed class FakeUserAccounts : IUserAccounts
{
    public LoginIdentity? CredentialsResult { get; set; }
    public LoginIdentity? ByEmailResult { get; set; }
    public bool EmailTaken { get; set; }
    public NewUser? Created { get; private set; }
    public int CreateCalls { get; private set; }
    public Guid CreatedId { get; set; } = Guid.Parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
    public Task<LoginIdentity?> VerifyCredentialsAsync(
        string email,
        string password,
        CancellationToken cancellationToken = default) => Task.FromResult(CredentialsResult);

    public Task<LoginIdentity?> FindByEmailAsync(string email, CancellationToken cancellationToken = default) =>
        Task.FromResult(ByEmailResult);

    public UserProfile? ProfileResult { get; set; }

    public Task<UserProfile?> GetUserProfileAsync(Guid userId, CancellationToken cancellationToken = default) =>
        Task.FromResult(ProfileResult);

    public LoginIdentity? ByIdResult { get; set; } =
        new(Guid.Empty, Guid.Empty, Array.Empty<string>());

    public Task<LoginIdentity?> FindByIdAsync(Guid userId, CancellationToken cancellationToken = default) =>
        Task.FromResult(ByIdResult);

    public Func<bool>? LockProbe { get; set; }
    public bool? CheckedWhileLocked { get; private set; }
    public bool? CreatedWhileLocked { get; private set; }

    public Task<Guid> CreateAsync(NewUser user, CancellationToken cancellationToken = default)
    {
        Created = user;
        CreateCalls++;
        CreatedWhileLocked = LockProbe?.Invoke();
        return Task.FromResult(CreatedId);
    }

    public (Guid UserId, string PhoneNumber)? PhoneNumberSet { get; private set; }

    public Task SetPhoneNumberAsync(Guid userId, string phoneNumber, CancellationToken cancellationToken = default)
    {
        PhoneNumberSet = (userId, phoneNumber);
        CurrentPhoneNumber = phoneNumber;
        return Task.CompletedTask;
    }

    public string? CurrentPhoneNumber { get; set; }

    public Task<string?> GetUserPhoneNumberAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        if (!UserExists)
        {
            throw new UserNotFoundException(userId);
        }

        return Task.FromResult(CurrentPhoneNumber);
    }

    public bool UserExists { get; set; } = true;
    public string CurrentRole { get; set; } = TenantRoles.Member;
    public HashSet<string> CurrentRoles { get; } = new(StringComparer.Ordinal);
    public int OtherTenantAdmins { get; set; }
    public (Guid UserId, string Role)? RoleSet { get; private set; }

    public Task<string> GetRoleAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        if (!UserExists)
        {
            throw new UserNotFoundException(userId);
        }

        return Task.FromResult(CurrentRole);
    }

    public Task<bool> IsInRoleAsync(Guid userId, string role, CancellationToken cancellationToken = default)
    {
        if (!UserExists)
        {
            throw new UserNotFoundException(userId);
        }

        return Task.FromResult(
            string.Equals(CurrentRole, role, StringComparison.Ordinal) || CurrentRoles.Contains(role));
    }

    public Task<int> CountOtherTenantAdminsAsync(Guid userId, CancellationToken cancellationToken = default) =>
        Task.FromResult(OtherTenantAdmins);

    public Task SetRoleAsync(Guid userId, string role, CancellationToken cancellationToken = default)
    {
        RoleSet = (userId, role);
        CurrentRole = role;
        return Task.CompletedTask;
    }

    public (Guid UserId, bool Enabled)? AccountEnabledSet { get; private set; }

    public Task SetAccountEnabledAsync(Guid userId, bool enabled, CancellationToken cancellationToken = default)
    {
        AccountEnabledSet = (userId, enabled);
        return Task.CompletedTask;
    }

    public (Guid UserId, string NewPassword)? PasswordSet { get; private set; }
    public Exception? SetPasswordThrows { get; set; }

    public Task SetPasswordAsync(Guid userId, string newPassword, CancellationToken cancellationToken = default)
    {
        if (SetPasswordThrows is not null)
        {
            throw SetPasswordThrows;
        }

        PasswordSet = (userId, newPassword);
        return Task.CompletedTask;
    }

    public Task<bool> EmailExistsAsync(string email, CancellationToken cancellationToken = default) =>
        Task.FromResult(EmailTaken);

    public bool HasAnyUser { get; set; }

    public Task<bool> TenantHasAnyUserAsync(CancellationToken cancellationToken = default)
    {
        CheckedWhileLocked = LockProbe?.Invoke();
        return Task.FromResult(HasAnyUser);
    }
}

public sealed class FakeTenantAccounts : ITenantAccounts
{
    public bool Exists { get; set; }

    public Task<bool> ExistsAsync(Guid tenantId, CancellationToken cancellationToken = default) =>
        Task.FromResult(Exists);

    public Guid? ProvisionedFor { get; private set; }
    public bool ProvisionedRequireSecondFactor { get; private set; }
    public int ProvisionCalls { get; private set; }

    public Task ProvisionAsync(
        Guid tenantId,
        bool requireSecondFactor,
        CancellationToken cancellationToken = default)
    {
        ProvisionedFor = tenantId;
        ProvisionedRequireSecondFactor = requireSecondFactor;
        ProvisionCalls++;
        return Task.CompletedTask;
    }

    public Guid? HoldingLockFor { get; private set; }

    public async Task<T> RunExclusivelyAsync<T>(
        Guid tenantId,
        Func<Task<T>> work,
        CancellationToken cancellationToken = default)
    {
        HoldingLockFor = tenantId;

        try
        {
            return await work();
        }
        finally
        {
            HoldingLockFor = null;
        }
    }
}

public sealed class FakeTrustedDevices : ITrustedDevices
{
    public bool Trusted { get; set; }
    public bool TrustGranted { get; set; } = true;
    public List<string> TrustAttempts { get; } = [];
    public List<string> CheckedDeviceIds { get; } = [];
    public Task<bool> IsTrustedAsync(Guid userId, string deviceId, CancellationToken cancellationToken = default)
    {
        CheckedDeviceIds.Add(deviceId);
        return Task.FromResult(Trusted);
    }

    public Exception? TrustThrows { get; set; }

    public Task<bool> TryTrustAsync(
        Guid userId,
        string deviceId,
        string fingerprint,
        CancellationToken cancellationToken = default)
    {
        TrustAttempts.Add(deviceId);

        if (TrustThrows is not null)
        {
            throw TrustThrows;
        }

        return Task.FromResult(TrustGranted);
    }

    public List<(Guid UserId, Guid? DeviceId)> Revocations { get; } = [];
    public IReadOnlyList<TrustedDeviceInfo> Devices { get; set; } = [];

    public Task<IReadOnlyList<TrustedDeviceInfo>> GetDevicesAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        Task.FromResult(Devices);

    public Task RevokeAsync(Guid userId, Guid? deviceId, CancellationToken cancellationToken = default)
    {
        Revocations.Add((userId, deviceId));
        return Task.CompletedTask;
    }
}

public sealed class FakeRefreshTokens : IRefreshTokens
{
    public List<(Guid UserId, DateTimeOffset RevokedAt)> UserRevocations { get; } = [];
    public List<(Guid FamilyId, DateTimeOffset RevokedAt)> FamilyRevocations { get; } = [];

    public Task<RefreshTokenLookup?> FindByHashAsync(string tokenHash, CancellationToken cancellationToken = default) =>
        Task.FromResult<RefreshTokenLookup?>(null);

    public Task AddAsync(RefreshToken token, CancellationToken cancellationToken = default) =>
        Task.CompletedTask;

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) =>
        Task.CompletedTask;

    public bool FamilyActive { get; set; } = true;

    public Task<bool> IsFamilyActiveAsync(Guid familyId, CancellationToken cancellationToken = default) =>
        Task.FromResult(FamilyActive);

    public Task RevokeFamilyAsync(Guid familyId, DateTimeOffset revokedAt, CancellationToken cancellationToken = default)
    {
        FamilyRevocations.Add((familyId, revokedAt));
        return Task.CompletedTask;
    }

    public Task RevokeByDeviceAsync(
        Guid userId,
        IReadOnlyCollection<string> deviceIds,
        DateTimeOffset revokedAt,
        CancellationToken cancellationToken = default) =>
        Task.CompletedTask;

    public Task RevokeAllForUserAsync(Guid userId, DateTimeOffset revokedAt, CancellationToken cancellationToken = default)
    {
        UserRevocations.Add((userId, revokedAt));
        return Task.CompletedTask;
    }
}

public sealed class FakeDeviceOtpService : IDeviceOtpService
{
    public List<(Guid UserId, string DeviceId)> Issued { get; } = [];
    public List<(Guid UserId, string DeviceId, string Code)> Consumed { get; } = [];
    public Exception? ConsumeThrows { get; set; }
    public Exception? IssueThrows { get; set; }
    public Task IssueAsync(Guid userId, string deviceId, CancellationToken cancellationToken = default)
    {
        if (IssueThrows is not null)
        {
            throw IssueThrows;
        }

        Issued.Add((userId, deviceId));
        return Task.CompletedTask;
    }

    public List<(Guid UserId, string DeviceId, string Code)> Committed { get; } = [];

    public List<(Guid UserId, DateTimeOffset InvalidatedAt)> Invalidations { get; } = [];

    public Task InvalidateAllForUserAsync(Guid userId, DateTimeOffset invalidatedAt, CancellationToken cancellationToken = default)
    {
        Invalidations.Add((userId, invalidatedAt));
        return Task.CompletedTask;
    }

    public async Task<T> ConsumeAsync<T>(
        Guid userId,
        string deviceId,
        string code,
        Func<Task<T>> onConsumed,
        CancellationToken cancellationToken = default)
    {
        if (ConsumeThrows is not null)
        {
            throw ConsumeThrows;
        }

        Consumed.Add((userId, deviceId, code));

        var result = await onConsumed();

        Committed.Add((userId, deviceId, code));
        return result;
    }

    public List<(Guid UserId, string NewPhoneNumber)> PhoneChangeIssued { get; } = [];
    public List<(Guid UserId, string Code)> PhoneChangeConsumed { get; } = [];
    public string? ConsumePhoneNumberChangeReturns { get; set; }
    public PhoneChangeIssueStatus IssueStatus { get; set; } = PhoneChangeIssueStatus.Issued;

    public Task<PhoneChangeIssueResult> IssuePhoneNumberChangeAsync(Guid userId, string newPhoneNumber, CancellationToken cancellationToken = default)
    {
        if (IssueThrows is not null)
        {
            throw IssueThrows;
        }

        if (IssueStatus == PhoneChangeIssueStatus.Issued)
        {
            PhoneChangeIssued.Add((userId, newPhoneNumber));
        }

        return Task.FromResult(new PhoneChangeIssueResult(IssueStatus, PendingExpiresInSeconds: 540));
    }

    public async Task<T> ConsumePhoneNumberChangeAsync<T>(
        Guid userId,
        string code,
        Func<string, Task<T>> onConsumed,
        CancellationToken cancellationToken = default)
    {
        if (ConsumeThrows is not null)
        {
            throw ConsumeThrows;
        }

        PhoneChangeConsumed.Add((userId, code));

        return await onConsumed(ConsumePhoneNumberChangeReturns ?? "+573000000000");
    }

    public List<Guid> PasswordResetIssued { get; } = [];
    public List<(Guid UserId, string Code)> PasswordResetConsumed { get; } = [];
    public Action? OnIssuePasswordReset { get; set; }

    public Task IssuePasswordResetAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        if (IssueThrows is not null)
        {
            throw IssueThrows;
        }

        PasswordResetIssued.Add(userId);
        OnIssuePasswordReset?.Invoke();
        return Task.CompletedTask;
    }

    public async Task<T> ConsumePasswordResetAsync<T>(
        Guid userId,
        string code,
        Func<Task<T>> onConsumed,
        CancellationToken cancellationToken = default)
    {
        if (ConsumeThrows is not null)
        {
            throw ConsumeThrows;
        }

        PasswordResetConsumed.Add((userId, code));
        return await onConsumed();
    }
}

public sealed class FakeSmsSender : ISmsSender
{
    public List<(string PhoneNumber, string Message)> Sent { get; } = [];
    public Exception? Throws { get; set; }

    public Task SendAsync(string phoneNumber, string message, CancellationToken cancellationToken = default)
    {
        if (Throws is not null)
        {
            throw Throws;
        }

        Sent.Add((phoneNumber, message));
        return Task.CompletedTask;
    }
}

public sealed class FakeJwtTokenService : IJwtTokenService
{
    public List<(Guid UserId, Guid TenantId, Guid SessionId, IReadOnlyCollection<string> Roles)> Requests { get; } = [];
    public Exception? Throws { get; set; }

    public AccessToken Create(Guid userId, Guid tenantId, Guid sessionId, IReadOnlyCollection<string> roles)
    {
        if (Throws is not null)
        {
            throw Throws;
        }

        Requests.Add((userId, tenantId, sessionId, roles));
        return new AccessToken($"jwt-para-{userId}", 900);
    }
}

public sealed class FakeRefreshTokenService : IRefreshTokenService
{
    public const string IssuedToken = "refresh-fake-token";

    public List<(Guid TenantId, Guid UserId, string DeviceId)> Issued { get; } = [];

    public Task<RefreshTokenIssue> IssueNewFamilyAsync(
        Guid tenantId,
        Guid userId,
        string deviceId,
        CancellationToken cancellationToken = default)
    {
        Issued.Add((tenantId, userId, deviceId));
        return Task.FromResult(new RefreshTokenIssue(IssuedToken, Guid.CreateVersion7()));
    }

    public Task<RefreshTokenSession> RotateAsync(
        string presentedToken,
        string deviceId,
        CancellationToken cancellationToken = default) =>
        throw new NotImplementedException("el test de rotación vive en Stockma.Infrastructure.Tests");

    public Task RevokeFamilyAsync(string presentedToken, CancellationToken cancellationToken = default) =>
        Task.CompletedTask;
}

public sealed class FakeTenantContext(Guid tenantId) : ITenantContext
{
    public Guid TenantId { get; private set; } = tenantId;
    public bool IsResolved => TenantId != Guid.Empty;
    public List<Guid> SetCalls { get; } = [];
    public Action? OnSet { get; set; }

    public void Set(Guid value)
    {
        SetCalls.Add(value);
        TenantId = value;
        OnSet?.Invoke();
    }
}

public sealed class FakeTenantSettingsProvider(ITenantContext tenantContext) : ITenantSettingsProvider
{
    public bool RequireSecondFactor { get; set; } = TenantSettings.DefaultRequireSecondFactor;
    public string? CountryCode { get; set; } = TenantSettings.DefaultCountryCode;
    public int Reads { get; private set; }
    public Guid? TenantIdWhenRead { get; private set; }
    public ExpiryThresholds Thresholds { get; set; } = ExpiryThresholds.Default();
    public TenantBranding? Branding { get; set; }

    public Task<ExpiryThresholds> GetExpiryThresholdsAsync(CancellationToken cancellationToken = default) =>
        Task.FromResult(Thresholds);

    public int SessionIdleTimeoutMinutes { get; set; } = TenantSettings.DefaultSessionIdleTimeoutMinutes;

    public Task<int> GetSessionIdleTimeoutMinutesAsync(CancellationToken cancellationToken = default) =>
        Task.FromResult(SessionIdleTimeoutMinutes);

    public Task<TenantBranding?> GetBrandingAsync(CancellationToken cancellationToken = default) =>
        Task.FromResult(Branding);

    public Task<bool> RequireSecondFactorAsync(CancellationToken cancellationToken = default)
    {
        Reads++;
        TenantIdWhenRead = tenantContext.TenantId;
        return Task.FromResult(RequireSecondFactor);
    }

    public Task<string?> GetCountryCodeAsync(CancellationToken cancellationToken = default) =>
        Task.FromResult(CountryCode);
}


public sealed class FakePlatformActivityRecorder : IPlatformActivityRecorder
{
    public List<PlatformActivityRecord> Records { get; } = [];
    public Task RecordAsync(PlatformActivityRecord record, CancellationToken cancellationToken = default)
    {
        Records.Add(record);
        return Task.CompletedTask;
    }
}
