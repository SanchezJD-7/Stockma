using Stockma.Domain.Common;
using Stockma.Domain.Enums;

namespace Stockma.Domain.Entities;

public class PlatformPayment : ITenantEntity
{
    private PlatformPayment()
    {
        Concept = string.Empty;
        Reference = string.Empty;
    }

    public PlatformPayment(
        Guid id,
        Guid tenantId,
        DateTimeOffset date,
        string concept,
        PlatformPaymentMethod method,
        string? brand,
        string? maskedAccount,
        string reference,
        long amountCop,
        PlatformPaymentStatus status,
        DateTimeOffset createdAt)
    {
        if (id == Guid.Empty)
        {
            throw new ArgumentException("El Id del pago no puede ser Guid.Empty.", nameof(id));
        }

        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("El TenantId del pago no puede ser Guid.Empty.", nameof(tenantId));
        }

        if (date == default)
        {
            throw new ArgumentException("La fecha del pago es obligatoria.", nameof(date));
        }

        if (string.IsNullOrWhiteSpace(concept))
        {
            throw new ArgumentException("El concepto del pago es obligatorio.", nameof(concept));
        }

        if (string.IsNullOrWhiteSpace(reference))
        {
            throw new ArgumentException("La referencia del pago es obligatoria.", nameof(reference));
        }

        if (amountCop < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(amountCop), "El monto del pago no puede ser negativo.");
        }

        if (createdAt == default)
        {
            throw new ArgumentException("La fecha de creación del pago es obligatoria.", nameof(createdAt));
        }

        Id = id;
        TenantId = tenantId;
        Date = date;
        Concept = concept.Trim();
        Method = method;
        Brand = Normalize(brand);
        MaskedAccount = Normalize(maskedAccount);
        Reference = reference.Trim();
        AmountCop = amountCop;
        Status = status;
        CreatedAt = createdAt;
    }

    public Guid Id { get; private set; }
    public Guid TenantId { get; private set; }
    public DateTimeOffset Date { get; private set; }
    public string Concept { get; private set; }
    public PlatformPaymentMethod Method { get; private set; }
    public string? Brand { get; private set; }
    public string? MaskedAccount { get; private set; }
    public string Reference { get; private set; }
    public long AmountCop { get; private set; }
    public PlatformPaymentStatus Status { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    private static string? Normalize(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
