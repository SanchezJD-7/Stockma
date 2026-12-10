using Stockma.Domain.Enums;

namespace Stockma.Domain.Entities;

public class Tenant
{
    private Tenant()
    {
        Name = string.Empty;
    }

    public Tenant(
        Guid id,
        string name,
        TenantStatus status,
        DateTimeOffset createdAt,
        string? businessType = null,
        string? plan = null,
        string? city = null,
        string? contactPhone = null)
    {
        if (id == Guid.Empty)
        {
            throw new ArgumentException("El Id del tenant no puede ser Guid.Empty.", nameof(id));
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new ArgumentException("El nombre del tenant es obligatorio.", nameof(name));
        }

        Id = id;
        Name = name.Trim();
        Status = status;
        CreatedAt = createdAt;
        UpdatedAt = createdAt;
        BusinessType = Normalize(businessType);
        Plan = Normalize(plan);
        City = Normalize(city);
        ContactPhone = Normalize(contactPhone);
    }

    public Guid Id { get; private set; }
    public string Name { get; private set; }
    public string? BusinessType { get; private set; }
    public string? Plan { get; private set; }
    public TenantStatus Status { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }
    public DateTimeOffset? LastActivityAt { get; private set; }
    public string? City { get; private set; }
    public string? ContactPhone { get; private set; }
    public TenantSettings? Settings { get; private set; }

    public void TouchActivity(DateTimeOffset occurredAt)
    {
        if (LastActivityAt is null || occurredAt > LastActivityAt)
        {
            LastActivityAt = occurredAt;
        }
    }

    public void MarkUpdated(DateTimeOffset occurredAt)
    {
        UpdatedAt = occurredAt;
    }

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
