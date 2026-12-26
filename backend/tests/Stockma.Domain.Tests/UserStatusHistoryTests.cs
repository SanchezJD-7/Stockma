using FluentAssertions;
using Stockma.Domain.Entities;
using Stockma.Domain.Enums;

namespace Stockma.Domain.Tests;

public class UserStatusHistoryTests
{
    private static readonly Guid UserId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly Guid TenantId = Guid.Parse("22222222-2222-2222-2222-222222222222");
    private static readonly DateTimeOffset OccurredAt = new(2026, 12, 1, 10, 30, 0, TimeSpan.Zero);

    [Fact]
    public void NewHistory_SetsProperties()
    {
        var history = new UserStatusHistory(
            UserId,
            TenantId,
            fromStatus: UserStatus.Trial,
            toStatus: UserStatus.Active,
            reason: " Invitación aceptada ",
            actorName: " María Gómez ",
            occurredAt: OccurredAt);

        history.Id.Should().NotBe(Guid.Empty);
        history.UserId.Should().Be(UserId);
        history.TenantId.Should().Be(TenantId);
        history.FromStatus.Should().Be(UserStatus.Trial);
        history.ToStatus.Should().Be(UserStatus.Active);
        history.Reason.Should().Be("Invitación aceptada");
        history.ActorName.Should().Be("María Gómez");
        history.OccurredAt.Should().Be(OccurredAt);
    }

    [Fact]
    public void NewHistory_AllowsNullFromStatus()
    {
        var history = new UserStatusHistory(
            UserId,
            TenantId,
            fromStatus: null,
            toStatus: UserStatus.Trial,
            reason: "Usuario invitado",
            actorName: "Sistema",
            occurredAt: OccurredAt);

        history.FromStatus.Should().BeNull();
    }

    [Fact]
    public void NewHistory_RejectsEmptyUserId()
    {
        var act = () => new UserStatusHistory(
            Guid.Empty,
            TenantId,
            UserStatus.Trial,
            UserStatus.Active,
            "Motivo",
            "Actor",
            OccurredAt);

        act.Should().Throw<ArgumentException>().WithParameterName("userId");
    }

    [Fact]
    public void NewHistory_RejectsEmptyTenantId()
    {
        var act = () => new UserStatusHistory(
            UserId,
            Guid.Empty,
            UserStatus.Trial,
            UserStatus.Active,
            "Motivo",
            "Actor",
            OccurredAt);

        act.Should().Throw<ArgumentException>().WithParameterName("tenantId");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void NewHistory_RejectsBlankReason(string reason)
    {
        var act = () => new UserStatusHistory(
            UserId,
            TenantId,
            UserStatus.Trial,
            UserStatus.Active,
            reason,
            "Actor",
            OccurredAt);

        act.Should().Throw<ArgumentException>().WithParameterName("reason");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void NewHistory_RejectsBlankActor(string actorName)
    {
        var act = () => new UserStatusHistory(
            UserId,
            TenantId,
            UserStatus.Trial,
            UserStatus.Active,
            "Motivo",
            actorName,
            OccurredAt);

        act.Should().Throw<ArgumentException>().WithParameterName("actorName");
    }

    [Fact]
    public void NewHistory_RejectsDefaultOccurredAt()
    {
        var act = () => new UserStatusHistory(
            UserId,
            TenantId,
            UserStatus.Trial,
            UserStatus.Active,
            "Motivo",
            "Actor",
            default);

        act.Should().Throw<ArgumentException>().WithParameterName("occurredAt");
    }
}
