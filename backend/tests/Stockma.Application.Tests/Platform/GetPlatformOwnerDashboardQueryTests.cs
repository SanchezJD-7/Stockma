using FluentAssertions;
using Stockma.Application.Platform.Dashboard;
using Stockma.Application.Platform.Tenants;
using Stockma.Domain.Enums;

namespace Stockma.Application.Tests;

public class GetPlatformOwnerDashboardQueryTests
{
    [Fact]
    public async Task Handle_sin_tenants_retorna_ceros_y_listas_vacias()
    {
        var reader = new FakePlatformDashboardReader(
            new TenantSummaryDto(0, 0, 0, 0),
            []);
        var handler = new GetPlatformOwnerDashboardQueryHandler(reader, TimeProvider.System);

        var result = await handler.Handle(new GetPlatformOwnerDashboardQuery(), CancellationToken.None);

        result.TenantSummary.Total.Should().Be(0);
        result.TenantSummary.Active.Should().Be(0);
        result.TenantSummary.Trial.Should().Be(0);
        result.TenantSummary.Suspended.Should().Be(0);
        result.RecentTenants.Should().BeEmpty();
        result.RecentActivity.Should().BeEmpty();
    }

    [Fact]
    public async Task Handle_pasa_ventana_de_30_dias_sin_limite()
    {
        var now = new DateTimeOffset(2026, 6, 15, 12, 0, 0, TimeSpan.Zero);
        var timeProvider = new FixedTimeProvider(now);
        var reader = new FakePlatformDashboardReader(
            new TenantSummaryDto(2, 1, 1, 0),
            [new RecentTenantDto(
                Guid.NewGuid(),
                "Reciente",
                "Basic",
                TenantStatus.Active,
                "Retail",
                new PlatformTenantDetailsDto("CABA", "+54", null, "admin@reciente.test", 1, 0m, now.AddDays(-1), now.AddDays(-1), null))]);
        var handler = new GetPlatformOwnerDashboardQueryHandler(reader, timeProvider);

        var result = await handler.Handle(new GetPlatformOwnerDashboardQuery(), CancellationToken.None);

        reader.LastCreatedSinceUtc.Should().Be(now.AddDays(-30));
        result.TenantSummary.Total.Should().Be(2);
        result.RecentTenants.Should().HaveCount(1);
        result.RecentActivity.Should().BeEmpty();
    }

    private sealed class FakePlatformDashboardReader(TenantSummaryDto summary, IReadOnlyList<RecentTenantDto> recentTenants)
        : IPlatformDashboardReader
    {
        public DateTimeOffset LastCreatedSinceUtc { get; private set; }

        public Task<TenantSummaryDto> GetTenantSummaryAsync(CancellationToken cancellationToken = default)
            => Task.FromResult(summary);

        public Task<IReadOnlyList<RecentTenantDto>> GetRecentTenantsAsync(DateTimeOffset createdSinceUtc, CancellationToken cancellationToken = default)
        {
            LastCreatedSinceUtc = createdSinceUtc;
            return Task.FromResult(recentTenants);
        }

        public Task<IReadOnlyList<PlatformDashboardActivityDto>> GetRecentActivityAsync(int take, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<PlatformDashboardActivityDto>>([]);
    }

    private sealed class FixedTimeProvider(DateTimeOffset utcNow) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => utcNow;
    }
}
