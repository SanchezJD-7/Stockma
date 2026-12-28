using FluentAssertions;
using Stockma.Application.Platform.Tenants;
using Stockma.Application.Platform;
using Stockma.Domain.Enums;

namespace Stockma.Application.Tests;

public class GetPlatformTenantsQueryTests
{
    [Fact]
    public async Task Handle_normaliza_search_menor_a_3_chars_como_null_y_aplica_defaults()
    {
        var reader = new FakePlatformTenantDirectoryReader();
        var handler = new GetPlatformTenantsQueryHandler(reader);

        var result = await handler.Handle(new GetPlatformTenantsQuery(Search: "ab", Page: 0, PageSize: 999), CancellationToken.None);

        reader.LastFilter.Should().NotBeNull();
        reader.LastFilter!.Search.Should().BeNull();
        reader.LastFilter.Page.Should().Be(1);
        reader.LastFilter.PageSize.Should().Be(10);
        result.Should().BeSameAs(reader.Result);
    }

    [Fact]
    public async Task Handle_pasa_filtros_validos_al_reader()
    {
        var reader = new FakePlatformTenantDirectoryReader();
        var handler = new GetPlatformTenantsQueryHandler(reader);
        var from = new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero);
        var to = new DateTimeOffset(2026, 12, 31, 0, 0, 0, TimeSpan.Zero);

        await handler.Handle(
            new GetPlatformTenantsQuery(
                Search: "  Farma  ",
                Sort: "name_desc",
                BusinessTypes: [" Retail ", "Farmacia"],
                Statuses: [TenantStatus.Active, TenantStatus.Trial],
                Plans: [" Pro ", "Basic"],
                From: from,
                To: to,
                Page: 2,
                PageSize: 10),
            CancellationToken.None);

        reader.LastFilter.Should().NotBeNull();
        reader.LastFilter!.Search.Should().Be("Farma");
        reader.LastFilter.Sort.Should().Be("name_desc");
        reader.LastFilter.BusinessTypes.Should().Equal("Retail", "Farmacia");
        reader.LastFilter.Statuses.Should().Equal(TenantStatus.Active, TenantStatus.Trial);
        reader.LastFilter.Plans.Should().Equal("Pro", "Basic");
        reader.LastFilter.From.Should().Be(from);
        reader.LastFilter.To.Should().Be(to);
        reader.LastFilter.Page.Should().Be(2);
        reader.LastFilter.PageSize.Should().Be(10);
    }

    private sealed class FakePlatformTenantDirectoryReader : IPlatformTenantDirectoryReader
    {
        public PlatformTenantsFilter? LastFilter { get; private set; }

        public PlatformTenantsResult Result { get; } = new(
            [new PlatformTenantListItemDto(
                Guid.NewGuid(),
                "Tenant Uno",
                TenantStatus.Active,
                "Pro",
                "Retail",
                new PlatformTenantDetailsDto("Bogota", "+57", null, null, 2, 0m, DateTimeOffset.UtcNow, DateTimeOffset.UtcNow, null))],
            new PlatformPaginationDto(1, 10, 1, 1),
            new PlatformTenantsChartsDto(
                [new PlatformTenantChartPointDto("Active", 1)],
                [new PlatformTenantChartPointDto("Pro", 1)],
                [new PlatformTenantChartPointDto("Retail", 1)]));

        public Task<PlatformTenantsResult> GetTenantsAsync(PlatformTenantsFilter filter, CancellationToken cancellationToken = default)
        {
            LastFilter = filter;
            return Task.FromResult(Result);
        }
    }
}
