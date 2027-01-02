using Stockma.Domain.Common;

namespace Stockma.Domain.Entities;

public class PlatformActivityEvent : ITenantEntity
{
    private PlatformActivityEvent()
    {
        TenantName = string.Empty;
        Action = string.Empty;
        Detail = string.Empty;
        ActorName = string.Empty;
        Icon = string.Empty;
    }

    public PlatformActivityEvent(
        Guid tenantId,
        string tenantName,
        string action,
        string detail,
        string actorName,
        string icon,
        DateTimeOffset occurredAt)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("El TenantId no puede ser Guid.Empty.", nameof(tenantId));
        }

        if (occurredAt == default)
        {
            throw new ArgumentException("La fecha es obligatoria.", nameof(occurredAt));
        }

        Id = Guid.CreateVersion7();
        TenantId = tenantId;
        TenantName = Required(tenantName, "El nombre del tenant es obligatorio.", nameof(tenantName));
        Action = Required(action, "La acción es obligatoria.", nameof(action));
        Detail = Required(detail, "El detalle es obligatorio.", nameof(detail));
        ActorName = Required(actorName, "El responsable es obligatorio.", nameof(actorName));
        Icon = Required(icon, "El ícono es obligatorio.", nameof(icon));
        OccurredAt = occurredAt;
    }

    private static string Required(string value, string message, string paramName)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new ArgumentException(message, paramName);
        }

        return value.Trim();
    }

    public Guid Id { get; private set; }
    public Guid TenantId { get; private set; }
    public string TenantName { get; private set; }
    public string Action { get; private set; }
    public string Detail { get; private set; }
    public string ActorName { get; private set; }
    public string Icon { get; private set; }
    public DateTimeOffset OccurredAt { get; private set; }
}
