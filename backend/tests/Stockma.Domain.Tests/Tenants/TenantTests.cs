using FluentAssertions;
using Stockma.Domain.Entities;
using Stockma.Domain.Enums;

namespace Stockma.Domain.Tests;

public class TenantTests
{
    private static readonly DateTimeOffset CreatedAt = new(2026, 1, 15, 10, 30, 0, TimeSpan.Zero);

    [Fact]
    public void TenantStatus_HasExpectedValues()
    {
        Enum.GetValues<TenantStatus>().Should().BeEquivalentTo(
            [TenantStatus.Active, TenantStatus.Trial, TenantStatus.Suspended]);
    }

    [Fact]
    public void Constructor_SetsRequiredProfileFields()
    {
        var id = Guid.NewGuid();

        var tenant = new Tenant(
            id,
            "  Farmacia Centro  ",
            TenantStatus.Active,
            CreatedAt,
            businessType: "  Retail  ",
            plan: "  Pro  ",
            city: "  Bogotá  ",
            contactPhone: "  +573001234567  ");

        tenant.Id.Should().Be(id);
        tenant.Name.Should().Be("Farmacia Centro");
        tenant.Status.Should().Be(TenantStatus.Active);
        tenant.CreatedAt.Should().Be(CreatedAt);
        tenant.BusinessType.Should().Be("Retail");
        tenant.Plan.Should().Be("Pro");
        tenant.City.Should().Be("Bogotá");
        tenant.ContactPhone.Should().Be("+573001234567");
    }

    [Fact]
    public void Constructor_AllowsOptionalProfileFieldsToBeNull()
    {
        var tenant = new Tenant(Guid.NewGuid(), "Tenant Uno", TenantStatus.Trial, CreatedAt);

        tenant.BusinessType.Should().BeNull();
        tenant.Plan.Should().BeNull();
        tenant.City.Should().BeNull();
        tenant.ContactPhone.Should().BeNull();
        tenant.Status.Should().Be(TenantStatus.Trial);
    }

    [Fact]
    public void Constructor_NormalizesEmptyOptionalFieldsToNull()
    {
        var tenant = new Tenant(
            Guid.NewGuid(),
            "Tenant Uno",
            TenantStatus.Suspended,
            CreatedAt,
            businessType: "  ",
            plan: "",
            city: "   ",
            contactPhone: "");

        tenant.BusinessType.Should().BeNull();
        tenant.Plan.Should().BeNull();
        tenant.City.Should().BeNull();
        tenant.ContactPhone.Should().BeNull();
    }

    [Fact]
    public void Constructor_RejectsEmptyId()
    {
        var act = () => new Tenant(Guid.Empty, "Tenant Uno", TenantStatus.Active, CreatedAt);

        act.Should().Throw<ArgumentException>().WithParameterName("id");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_RejectsBlankName(string name)
    {
        var act = () => new Tenant(Guid.NewGuid(), name, TenantStatus.Active, CreatedAt);

        act.Should().Throw<ArgumentException>().WithParameterName("name");
    }

    [Fact]
    public void Constructor_SetsUpdatedAtToCreatedAtAndLastActivityAtToNull()
    {
        var tenant = new Tenant(Guid.NewGuid(), "Tenant Uno", TenantStatus.Active, CreatedAt);

        tenant.UpdatedAt.Should().Be(CreatedAt);
        tenant.LastActivityAt.Should().BeNull();
    }

    [Fact]
    public void TouchActivity_SetsLastActivityAt_WithoutChangingCreatedAtOrUpdatedAt()
    {
        var tenant = new Tenant(Guid.NewGuid(), "Tenant Uno", TenantStatus.Active, CreatedAt);
        var activityAt = CreatedAt.AddHours(5);

        tenant.TouchActivity(activityAt);

        tenant.LastActivityAt.Should().Be(activityAt);
        tenant.CreatedAt.Should().Be(CreatedAt);
        tenant.UpdatedAt.Should().Be(CreatedAt);
    }

    [Fact]
    public void TouchActivity_KeepsLatestActivityWhenEarlierValueIsProvided()
    {
        var tenant = new Tenant(Guid.NewGuid(), "Tenant Uno", TenantStatus.Active, CreatedAt);
        var latestActivity = CreatedAt.AddHours(2);
        var earlierActivity = CreatedAt.AddHours(1);

        tenant.TouchActivity(latestActivity);
        tenant.TouchActivity(earlierActivity);

        tenant.LastActivityAt.Should().Be(latestActivity);
        tenant.CreatedAt.Should().Be(CreatedAt);
        tenant.UpdatedAt.Should().Be(CreatedAt);
    }

    [Fact]
    public void MarkUpdated_UpdatesUpdatedAt_WithoutChangingCreatedAtOrLastActivityAt()
    {
        var tenant = new Tenant(Guid.NewGuid(), "Tenant Uno", TenantStatus.Active, CreatedAt);
        var updatedAt = CreatedAt.AddDays(3);

        tenant.MarkUpdated(updatedAt);

        tenant.UpdatedAt.Should().Be(updatedAt);
        tenant.CreatedAt.Should().Be(CreatedAt);
        tenant.LastActivityAt.Should().BeNull();
    }
}
