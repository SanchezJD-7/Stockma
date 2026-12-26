using Microsoft.AspNetCore.Identity;
using Stockma.Domain.Common;
using Stockma.Domain.Enums;

namespace Stockma.Infrastructure.Identity;

public class ApplicationUser : IdentityUser<Guid>, ITenantEntity
{
    public ApplicationUser()
    {
        DisplayName = string.Empty;
    }

    public ApplicationUser(Guid tenantId, string email)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("El TenantId no puede ser Guid.Empty.", nameof(tenantId));
        }

        if (string.IsNullOrWhiteSpace(email))
        {
            throw new ArgumentException("El email es obligatorio.", nameof(email));
        }

        var normalizedEmail = email.Trim();

        Id = Guid.CreateVersion7();
        TenantId = tenantId;
        Email = normalizedEmail;
        UserName = Email;
        DisplayName = normalizedEmail;
        Status = UserStatus.Active;
        CreatedAt = DateTimeOffset.UtcNow;
    }

    public Guid TenantId { get; private set; }
    public string DisplayName { get; private set; } = string.Empty;
    public UserStatus Status { get; private set; } = UserStatus.Active;
    public DateTimeOffset CreatedAt { get; private set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? LastAccessAt { get; private set; }
    public DateTimeOffset? SuspendedAt { get; private set; }
}
