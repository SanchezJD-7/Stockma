using FluentAssertions;
using Stockma.Domain.Entities;

namespace Stockma.Domain.Tests;

public class PlatformActivityEventTests
{
    private static readonly Guid TenantId = Guid.Parse("22222222-2222-2222-2222-222222222222");
    private static readonly DateTimeOffset OccurredAtUtc = new(2026, 12, 2, 10, 27, 0, TimeSpan.Zero);

    [Fact]
    public void NewEvent_SetsPropertiesAndTrims()
    {
        var activityEvent = new PlatformActivityEvent(
            tenantId: TenantId,
            tenantName: " Farmacia Central ",
            action: " Cambio de plan ",
            detail: " Actualizó de Básico a Pro. ",
            actorName: " Admin Stockma ",
            icon: " workspace_premium ",
            occurredAt: OccurredAtUtc);

        activityEvent.Id.Should().NotBe(Guid.Empty);
        activityEvent.TenantId.Should().Be(TenantId);
        activityEvent.TenantName.Should().Be("Farmacia Central");
        activityEvent.Action.Should().Be("Cambio de plan");
        activityEvent.Detail.Should().Be("Actualizó de Básico a Pro.");
        activityEvent.ActorName.Should().Be("Admin Stockma");
        activityEvent.Icon.Should().Be("workspace_premium");
        activityEvent.OccurredAt.Should().Be(OccurredAtUtc);
    }

    [Fact]
    public void NewEvent_AllowsSystemActor()
    {
        var activityEvent = new PlatformActivityEvent(
            TenantId,
            "Farmacia Central",
            "Pago registrado",
            "Se registró un pago automático.",
            "Sistema",
            "payments",
            OccurredAtUtc);

        activityEvent.ActorName.Should().Be("Sistema");
    }

    [Fact]
    public void NewEvent_PreservesUtcOffset()
    {
        var occurredAt = new DateTimeOffset(2026, 12, 2, 5, 27, 0, TimeSpan.FromHours(-5));

        var activityEvent = new PlatformActivityEvent(
            TenantId,
            "Farmacia Central",
            "Cambio de plan",
            "Detalle",
            "Sistema",
            "workspace_premium",
            occurredAt);

        activityEvent.OccurredAt.Should().Be(occurredAt);
        activityEvent.OccurredAt.Offset.Should().Be(TimeSpan.FromHours(-5));
    }

    [Fact]
    public void NewEvent_RejectsEmptyTenantId()
    {
        var act = () => new PlatformActivityEvent(
            Guid.Empty,
            "Farmacia Central",
            "Cambio de plan",
            "Detalle",
            "Sistema",
            "workspace_premium",
            OccurredAtUtc);

        act.Should().Throw<ArgumentException>().WithParameterName("tenantId");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void NewEvent_RejectsBlankTenantName(string tenantName)
    {
        var act = () => new PlatformActivityEvent(
            TenantId,
            tenantName,
            "Cambio de plan",
            "Detalle",
            "Sistema",
            "workspace_premium",
            OccurredAtUtc);

        act.Should().Throw<ArgumentException>().WithParameterName("tenantName");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void NewEvent_RejectsBlankAction(string action)
    {
        var act = () => new PlatformActivityEvent(
            TenantId,
            "Farmacia Central",
            action,
            "Detalle",
            "Sistema",
            "workspace_premium",
            OccurredAtUtc);

        act.Should().Throw<ArgumentException>().WithParameterName("action");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void NewEvent_RejectsBlankDetail(string detail)
    {
        var act = () => new PlatformActivityEvent(
            TenantId,
            "Farmacia Central",
            "Cambio de plan",
            detail,
            "Sistema",
            "workspace_premium",
            OccurredAtUtc);

        act.Should().Throw<ArgumentException>().WithParameterName("detail");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void NewEvent_RejectsBlankActorName(string actorName)
    {
        var act = () => new PlatformActivityEvent(
            TenantId,
            "Farmacia Central",
            "Cambio de plan",
            "Detalle",
            actorName,
            "workspace_premium",
            OccurredAtUtc);

        act.Should().Throw<ArgumentException>().WithParameterName("actorName");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void NewEvent_RejectsBlankIcon(string icon)
    {
        var act = () => new PlatformActivityEvent(
            TenantId,
            "Farmacia Central",
            "Cambio de plan",
            "Detalle",
            "Sistema",
            icon,
            OccurredAtUtc);

        act.Should().Throw<ArgumentException>().WithParameterName("icon");
    }

    [Fact]
    public void NewEvent_RejectsDefaultOccurredAt()
    {
        var act = () => new PlatformActivityEvent(
            TenantId,
            "Farmacia Central",
            "Cambio de plan",
            "Detalle",
            "Sistema",
            "workspace_premium",
            default);

        act.Should().Throw<ArgumentException>().WithParameterName("occurredAt");
    }
}
