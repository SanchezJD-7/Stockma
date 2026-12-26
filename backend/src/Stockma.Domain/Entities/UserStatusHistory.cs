using Stockma.Domain.Common;
using Stockma.Domain.Enums;

namespace Stockma.Domain.Entities;

public class UserStatusHistory : ITenantEntity
{
    private UserStatusHistory()
    {
        Reason = string.Empty;
        ActorName = string.Empty;
    }

    public UserStatusHistory(
        Guid userId,
        Guid tenantId,
        UserStatus? fromStatus,
        UserStatus toStatus,
        string reason,
        string actorName,
        DateTimeOffset occurredAt)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("El UserId no puede ser Guid.Empty.", nameof(userId));
        }

        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("El TenantId no puede ser Guid.Empty.", nameof(tenantId));
        }

        if (string.IsNullOrWhiteSpace(reason))
        {
            throw new ArgumentException("El motivo es obligatorio.", nameof(reason));
        }

        if (string.IsNullOrWhiteSpace(actorName))
        {
            throw new ArgumentException("El responsable es obligatorio.", nameof(actorName));
        }

        if (occurredAt == default)
        {
            throw new ArgumentException("La fecha es obligatoria.", nameof(occurredAt));
        }

        Id = Guid.CreateVersion7();
        UserId = userId;
        TenantId = tenantId;
        FromStatus = fromStatus;
        ToStatus = toStatus;
        Reason = reason.Trim();
        ActorName = actorName.Trim();
        OccurredAt = occurredAt;
    }

    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public Guid TenantId { get; private set; }
    public UserStatus? FromStatus { get; private set; }
    public UserStatus ToStatus { get; private set; }
    public string Reason { get; private set; }
    public string ActorName { get; private set; }
    public DateTimeOffset OccurredAt { get; private set; }
}
