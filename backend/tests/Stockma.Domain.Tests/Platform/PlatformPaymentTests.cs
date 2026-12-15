using FluentAssertions;
using Stockma.Domain.Entities;
using Stockma.Domain.Enums;

namespace Stockma.Domain.Tests;

public class PlatformPaymentTests
{
    private static readonly DateTimeOffset Date = new(2026, 12, 1, 15, 30, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset CreatedAt = new(2026, 12, 1, 15, 35, 0, TimeSpan.Zero);

    [Fact]
    public void PlatformPaymentStatus_HasExpectedValues()
    {
        Enum.GetValues<PlatformPaymentStatus>().Should().BeEquivalentTo(
            [
                PlatformPaymentStatus.Completed,
                PlatformPaymentStatus.Pending,
                PlatformPaymentStatus.Failed,
                PlatformPaymentStatus.Refunded
            ]);
    }

    [Fact]
    public void PlatformPaymentMethod_HasExpectedValues()
    {
        Enum.GetValues<PlatformPaymentMethod>().Should().BeEquivalentTo(
            [PlatformPaymentMethod.Card, PlatformPaymentMethod.Transfer]);
    }

    [Fact]
    public void Constructor_SetsRequiredFields_AndNormalizesOptionalValues()
    {
        var id = Guid.NewGuid();
        var tenantId = Guid.NewGuid();

        var payment = new PlatformPayment(
            id,
            tenantId,
            Date,
            "  Suscripción mensual  ",
            PlatformPaymentMethod.Card,
            brand: "  Visa  ",
            maskedAccount: "  **** 4242  ",
            reference: "  PAY-001  ",
            amountCop: 150000,
            status: PlatformPaymentStatus.Completed,
            createdAt: CreatedAt);

        payment.Id.Should().Be(id);
        payment.TenantId.Should().Be(tenantId);
        payment.Date.Should().Be(Date);
        payment.Concept.Should().Be("Suscripción mensual");
        payment.Method.Should().Be(PlatformPaymentMethod.Card);
        payment.Brand.Should().Be("Visa");
        payment.MaskedAccount.Should().Be("**** 4242");
        payment.Reference.Should().Be("PAY-001");
        payment.AmountCop.Should().Be(150000);
        payment.Status.Should().Be(PlatformPaymentStatus.Completed);
        payment.CreatedAt.Should().Be(CreatedAt);
    }

    [Fact]
    public void Constructor_NormalizesEmptyOptionalFieldsToNull()
    {
        var payment = new PlatformPayment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Date,
            "Pago",
            PlatformPaymentMethod.Transfer,
            brand: "  ",
            maskedAccount: "",
            reference: "REF-1",
            amountCop: 0,
            status: PlatformPaymentStatus.Pending,
            createdAt: CreatedAt);

        payment.Brand.Should().BeNull();
        payment.MaskedAccount.Should().BeNull();
        payment.AmountCop.Should().Be(0);
    }

    [Fact]
    public void Constructor_RejectsEmptyId()
    {
        var act = () => new PlatformPayment(
            Guid.Empty,
            Guid.NewGuid(),
            Date,
            "Pago",
            PlatformPaymentMethod.Card,
            brand: null,
            maskedAccount: "**** 4242",
            reference: "REF-1",
            amountCop: 1000,
            status: PlatformPaymentStatus.Completed,
            createdAt: CreatedAt);

        act.Should().Throw<ArgumentException>().WithParameterName("id");
    }

    [Fact]
    public void Constructor_RejectsEmptyTenantId()
    {
        var act = () => new PlatformPayment(
            Guid.NewGuid(),
            Guid.Empty,
            Date,
            "Pago",
            PlatformPaymentMethod.Card,
            brand: null,
            maskedAccount: "**** 4242",
            reference: "REF-1",
            amountCop: 1000,
            status: PlatformPaymentStatus.Completed,
            createdAt: CreatedAt);

        act.Should().Throw<ArgumentException>().WithParameterName("tenantId");
    }

    [Fact]
    public void Constructor_RejectsNegativeAmount()
    {
        var act = () => new PlatformPayment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Date,
            "Pago",
            PlatformPaymentMethod.Card,
            brand: null,
            maskedAccount: "**** 4242",
            reference: "REF-1",
            amountCop: -1,
            status: PlatformPaymentStatus.Completed,
            createdAt: CreatedAt);

        act.Should().Throw<ArgumentOutOfRangeException>().WithParameterName("amountCop");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_RejectsBlankReference(string reference)
    {
        var act = () => new PlatformPayment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Date,
            "Pago",
            PlatformPaymentMethod.Card,
            brand: null,
            maskedAccount: "**** 4242",
            reference: reference,
            amountCop: 1000,
            status: PlatformPaymentStatus.Completed,
            createdAt: CreatedAt);

        act.Should().Throw<ArgumentException>().WithParameterName("reference");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_RejectsBlankConcept(string concept)
    {
        var act = () => new PlatformPayment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Date,
            concept,
            PlatformPaymentMethod.Card,
            brand: null,
            maskedAccount: "**** 4242",
            reference: "REF-1",
            amountCop: 1000,
            status: PlatformPaymentStatus.Completed,
            createdAt: CreatedAt);

        act.Should().Throw<ArgumentException>().WithParameterName("concept");
    }

    [Fact]
    public void Constructor_RejectsDefaultDate()
    {
        var act = () => new PlatformPayment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            default,
            "Pago",
            PlatformPaymentMethod.Card,
            brand: null,
            maskedAccount: "**** 4242",
            reference: "REF-1",
            amountCop: 1000,
            status: PlatformPaymentStatus.Completed,
            createdAt: CreatedAt);

        act.Should().Throw<ArgumentException>().WithParameterName("date");
    }

    [Fact]
    public void Constructor_RejectsDefaultCreatedAt()
    {
        var act = () => new PlatformPayment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Date,
            "Pago",
            PlatformPaymentMethod.Card,
            brand: null,
            maskedAccount: "**** 4242",
            reference: "REF-1",
            amountCop: 1000,
            status: PlatformPaymentStatus.Completed,
            createdAt: default);

        act.Should().Throw<ArgumentException>().WithParameterName("createdAt");
    }
}
