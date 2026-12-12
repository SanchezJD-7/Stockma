using FluentAssertions;
using Stockma.Application.Platform.Income;
using Stockma.Domain.Enums;

namespace Stockma.Application.Tests;

public class ExportPlatformIncomeQueryTests
{
    [Fact]
    public async Task Handle_csv_usa_filtros_sin_paginacion_y_devuelve_metadata_de_archivo()
    {
        var now = new DateTimeOffset(2026, 12, 12, 12, 0, 0, TimeSpan.Zero);
        var reader = new FakePlatformIncomeReader();
        var handler = new ExportPlatformIncomeQueryHandler(reader, new FixedTimeProvider(now));

        var result = await handler.Handle(
            new ExportPlatformIncomeQuery(
                Search: "  REF-ALPHA  ",
                Statuses: [PlatformPaymentStatus.Completed],
                Methods: [PlatformPaymentMethod.Card],
                Period: "last_month",
                From: new DateTimeOffset(2026, 09, 01, 0, 0, 0, TimeSpan.Zero),
                To: new DateTimeOffset(2026, 09, 30, 23, 59, 59, TimeSpan.Zero),
                Format: "csv"),
            CancellationToken.None);

        reader.LastExportFilter.Should().NotBeNull();
        reader.LastExportFilter!.Search.Should().Be("REF-ALPHA");
        reader.LastExportFilter.Statuses.Should().Equal(PlatformPaymentStatus.Completed);
        reader.LastExportFilter.Methods.Should().Equal(PlatformPaymentMethod.Card);
        reader.LastExportFilter.Period.Should().Be("last_month");
        reader.LastExportFilter.From.Should().Be(new DateTimeOffset(2026, 09, 01, 0, 0, 0, TimeSpan.Zero));
        reader.LastExportFilter.To.Should().Be(new DateTimeOffset(2026, 09, 30, 23, 59, 59, TimeSpan.Zero));
        reader.LastExportFilter.Page.Should().Be(1);
        reader.LastExportFilter.PageSize.Should().Be(int.MaxValue);

        result.ContentType.Should().Be("text/csv; charset=utf-8");
        result.FileName.Should().Be("income-20261212.csv");

        var csv = System.Text.Encoding.UTF8.GetString(result.Content);
        var lines = csv.Replace("\r\n", "\n").Split('\n', StringSplitOptions.RemoveEmptyEntries);
        lines.Should().HaveCount(2);
        lines[0].Should().Be("Fecha,Tenant,Concepto,Método/Cuenta,Referencia,Monto COP,Estado");
        lines[1].Should().Contain("Farmacia Alpha");
        lines[1].Should().Contain("REF-ALPHA-001");
        lines[1].Should().Contain("120000");
        lines[1].Should().Contain("Visa **** 4242");
        lines[1].Should().Contain("Completed");
    }

    [Fact]
    public async Task Handle_csv_sin_resultados_devuelve_solo_encabezado()
    {
        var now = new DateTimeOffset(2026, 01, 05, 0, 0, 0, TimeSpan.Zero);
        var reader = new FakePlatformIncomeReader { ExportRows = [] };
        var handler = new ExportPlatformIncomeQueryHandler(reader, new FixedTimeProvider(now));

        var result = await handler.Handle(new ExportPlatformIncomeQuery(Format: "csv"), CancellationToken.None);

        result.FileName.Should().Be("income-20260105.csv");
        var csv = System.Text.Encoding.UTF8.GetString(result.Content);
        var lines = csv.Replace("\r\n", "\n").Split('\n', StringSplitOptions.RemoveEmptyEntries);
        lines.Should().ContainSingle();
        lines[0].Should().Contain("Fecha");
    }

    private sealed class FakePlatformIncomeReader : IPlatformIncomeReader
    {
        public PlatformIncomeFilter? LastFilter { get; private set; }
        public PlatformIncomeFilter? LastExportFilter { get; private set; }

        public IReadOnlyList<PlatformIncomeItemDto> ExportRows { get; set; } =
        [
            new PlatformIncomeItemDto(
                Guid.NewGuid(),
                Guid.NewGuid(),
                "Farmacia Alpha",
                new DateTimeOffset(2026, 11, 10, 10, 0, 0, TimeSpan.Zero),
                "Suscripcion mensual",
                PlatformPaymentMethod.Card,
                "Visa",
                "**** 4242",
                "REF-ALPHA-001",
                120000,
                PlatformPaymentStatus.Completed)
        ];

        public PlatformIncomeResult Result { get; } = new(
            new PlatformIncomeSummaryDto(0, 0, 0, 0, 0),
            [],
            new PlatformIncomeChartsDto([], [], []),
            new PlatformIncomePaginationDto(1, 10, 0, 0));

        public Task<PlatformIncomeResult> GetIncomeAsync(PlatformIncomeFilter filter, CancellationToken cancellationToken = default)
        {
            LastFilter = filter;
            return Task.FromResult(Result);
        }

        public Task<IReadOnlyList<PlatformIncomeItemDto>> GetIncomeExportRowsAsync(PlatformIncomeFilter filter, CancellationToken cancellationToken = default)
        {
            LastExportFilter = filter;
            return Task.FromResult(ExportRows);
        }
    }

    private sealed class FixedTimeProvider(DateTimeOffset utcNow) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => utcNow;
    }
}
