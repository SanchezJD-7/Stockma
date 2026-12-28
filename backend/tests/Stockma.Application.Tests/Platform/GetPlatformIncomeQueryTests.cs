using FluentAssertions;
using Stockma.Application.Platform.Income;
using Stockma.Application.Platform;
using Stockma.Domain.Enums;

namespace Stockma.Application.Tests;

public class GetPlatformIncomeQueryTests
{
    [Fact]
    public async Task Handle_normaliza_search_menor_a_3_chars_y_aplica_defaults()
    {
        var reader = new FakePlatformIncomeReader();
        var handler = new GetPlatformIncomeQueryHandler(reader, new FixedTimeProvider(new DateTimeOffset(2026, 12, 12, 12, 0, 0, TimeSpan.Zero)));

        var result = await handler.Handle(new GetPlatformIncomeQuery(Search: "ab", Page: 0, PageSize: 999), CancellationToken.None);

        reader.LastFilter.Should().NotBeNull();
        reader.LastFilter!.Search.Should().BeNull();
        reader.LastFilter.Page.Should().Be(1);
        reader.LastFilter.PageSize.Should().Be(10);
        reader.LastFilter.Period.Should().Be("all");
        result.Should().BeSameAs(reader.Result);
    }

    [Fact]
    public async Task Handle_pasa_filtros_validos_y_prioriza_rango_explicito_sobre_periodo()
    {
        var now = new DateTimeOffset(2026, 12, 12, 12, 0, 0, TimeSpan.Zero);
        var reader = new FakePlatformIncomeReader();
        var handler = new GetPlatformIncomeQueryHandler(reader, new FixedTimeProvider(now));
        var from = new DateTimeOffset(2026, 09, 01, 0, 0, 0, TimeSpan.Zero);
        var to = new DateTimeOffset(2026, 09, 30, 23, 59, 59, TimeSpan.Zero);

        await handler.Handle(
            new GetPlatformIncomeQuery(
                Search: "  REF-ALPHA  ",
                Statuses: [PlatformPaymentStatus.Completed, PlatformPaymentStatus.Pending],
                Methods: [PlatformPaymentMethod.Card],
                Period: "last_month",
                From: from,
                To: to,
                Page: 2,
                PageSize: 10),
            CancellationToken.None);

        reader.LastFilter.Should().NotBeNull();
        reader.LastFilter!.Search.Should().Be("REF-ALPHA");
        reader.LastFilter.Statuses.Should().Equal(PlatformPaymentStatus.Completed, PlatformPaymentStatus.Pending);
        reader.LastFilter.Methods.Should().Equal(PlatformPaymentMethod.Card);
        reader.LastFilter.Period.Should().Be("last_month");
        reader.LastFilter.From.Should().Be(from);
        reader.LastFilter.To.Should().Be(to);
        reader.LastFilter.Page.Should().Be(2);
        reader.LastFilter.PageSize.Should().Be(10);
    }

    [Fact]
    public async Task Handle_periodo_last_week_calcula_rango_desde_utc_now_cuando_no_hay_rango_explicito()
    {
        var now = new DateTimeOffset(2026, 12, 12, 12, 0, 0, TimeSpan.Zero);
        var reader = new FakePlatformIncomeReader();
        var handler = new GetPlatformIncomeQueryHandler(reader, new FixedTimeProvider(now));

        await handler.Handle(new GetPlatformIncomeQuery(Period: "last_week"), CancellationToken.None);

        reader.LastFilter.Should().NotBeNull();
        reader.LastFilter!.From.Should().Be(now.AddDays(-7));
        reader.LastFilter.To.Should().Be(now);
    }

    private sealed class FakePlatformIncomeReader : IPlatformIncomeReader
    {
        public PlatformIncomeFilter? LastFilter { get; private set; }

        public PlatformIncomeResult Result { get; } = new(
            new PlatformIncomeSummaryDto(0, 0, 0, 0, 0),
            [],
            new PlatformIncomeChartsDto([], [], []),
            new PlatformPaginationDto(1, 10, 0, 0));

        public Task<PlatformIncomeResult> GetIncomeAsync(PlatformIncomeFilter filter, CancellationToken cancellationToken = default)
        {
            LastFilter = filter;
            return Task.FromResult(Result);
        }

        public Task<IReadOnlyList<PlatformIncomeItemDto>> GetIncomeExportRowsAsync(PlatformIncomeFilter filter, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<PlatformIncomeItemDto>>([]);
    }

    private sealed class FixedTimeProvider(DateTimeOffset utcNow) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => utcNow;
    }
}
