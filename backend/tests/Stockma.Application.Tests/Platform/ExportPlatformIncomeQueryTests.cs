using FluentAssertions;
using Stockma.Application.Platform.Income;
using Stockma.Application.Platform;
using Stockma.Domain.Enums;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Tests;

public class ExportPlatformIncomeQueryTests
{
    [Fact]
    public async Task Handle_csv_usa_filtros_sin_paginacion_y_devuelve_metadata_de_archivo()
    {
        var now = new DateTimeOffset(2026, 12, 12, 12, 0, 0, TimeSpan.Zero);
        var reader = new FakePlatformIncomeReader();
        var pdf = new FakePlatformIncomePdfExporter();
        var handler = new ExportPlatformIncomeQueryHandler(reader, pdf, new FixedTimeProvider(now));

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

        var csv = System.Text.Encoding.UTF8.GetString(result.Content).TrimStart('\uFEFF');
        var lines = csv.Replace("\r\n", "\n").Split('\n', StringSplitOptions.RemoveEmptyEntries);
        lines.Should().HaveCount(2);
        lines[0].Should().Be("Fecha,Tenant,Concepto,Método/Cuenta,Referencia,Monto COP,Estado");
        lines[1].Should().Contain("Farmacia Alpha");
        lines[1].Should().Contain("REF-ALPHA-001");
        lines[1].Should().Contain("120000");
        lines[1].Should().Contain("Visa **** 4242");
        lines[1].Should().Contain("Completed");
        pdf.Called.Should().BeFalse();
    }

    [Fact]
    public async Task Handle_csv_sin_resultados_devuelve_solo_encabezado()
    {
        var now = new DateTimeOffset(2026, 01, 05, 0, 0, 0, TimeSpan.Zero);
        var reader = new FakePlatformIncomeReader { ExportRows = [] };
        var pdf = new FakePlatformIncomePdfExporter();
        var handler = new ExportPlatformIncomeQueryHandler(reader, pdf, new FixedTimeProvider(now));

        var result = await handler.Handle(new ExportPlatformIncomeQuery(Format: "csv"), CancellationToken.None);

        result.FileName.Should().Be("income-20260105.csv");
        var csv = System.Text.Encoding.UTF8.GetString(result.Content).TrimStart('\uFEFF');
        var lines = csv.Replace("\r\n", "\n").Split('\n', StringSplitOptions.RemoveEmptyEntries);
        lines.Should().ContainSingle();
        lines[0].Should().Contain("Fecha");
        pdf.Called.Should().BeFalse();
    }

    [Fact]
    public async Task Handle_pdf_usa_mismos_filtros_sin_paginacion_y_devuelve_metadata_de_archivo()
    {
        var now = new DateTimeOffset(2026, 12, 12, 12, 0, 0, TimeSpan.Zero);
        var reader = new FakePlatformIncomeReader();
        var pdf = new FakePlatformIncomePdfExporter { BytesToReturn = [0x25, 0x50, 0x44, 0x46, 0x2D] };
        var handler = new ExportPlatformIncomeQueryHandler(reader, pdf, new FixedTimeProvider(now));

        var result = await handler.Handle(
            new ExportPlatformIncomeQuery(
                Search: "  REF-ALPHA  ",
                Statuses: [PlatformPaymentStatus.Completed],
                Methods: [PlatformPaymentMethod.Card],
                Period: "last_month",
                From: new DateTimeOffset(2026, 09, 01, 0, 0, 0, TimeSpan.Zero),
                To: new DateTimeOffset(2026, 09, 30, 23, 59, 59, TimeSpan.Zero),
                Format: "pdf"),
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

        result.ContentType.Should().Be("application/pdf");
        result.FileName.Should().Be("income-20261212.pdf");
        result.Content.Should().NotBeEmpty();
        result.Content.Should().Equal(pdf.BytesToReturn);

        pdf.Called.Should().BeTrue();
        pdf.LastData.Should().NotBeNull();
        pdf.LastData!.GeneratedAtUtc.Should().Be(now);
        pdf.LastData.Filter.Search.Should().Be("REF-ALPHA");
        pdf.LastData.Filter.Period.Should().Be("last_month");
        pdf.LastData.Rows.Should().HaveCount(1);
        pdf.LastData.Rows[0].Reference.Should().Be("REF-ALPHA-001");
        pdf.LastData.Summary.MovementCount.Should().Be(1);
        pdf.LastData.Summary.CompletedCount.Should().Be(1);
        pdf.LastData.Summary.TotalReceivedCop.Should().Be(120000);
        pdf.LastData.Summary.PendingCount.Should().Be(0);
        pdf.LastData.Summary.PendingAmountCop.Should().Be(0);
    }

    [Fact]
    public async Task Handle_pdf_sin_resultados_genera_pdf_con_resumen_en_cero()
    {
        var now = new DateTimeOffset(2026, 01, 05, 0, 0, 0, TimeSpan.Zero);
        var reader = new FakePlatformIncomeReader { ExportRows = [] };
        var pdf = new FakePlatformIncomePdfExporter { BytesToReturn = [1, 2, 3] };
        var handler = new ExportPlatformIncomeQueryHandler(reader, pdf, new FixedTimeProvider(now));

        var result = await handler.Handle(new ExportPlatformIncomeQuery(Format: "pdf"), CancellationToken.None);

        result.ContentType.Should().Be("application/pdf");
        result.FileName.Should().Be("income-20260105.pdf");
        result.Content.Should().NotBeEmpty();
        pdf.LastData.Should().NotBeNull();
        pdf.LastData!.Rows.Should().BeEmpty();
        pdf.LastData.Summary.MovementCount.Should().Be(0);
        pdf.LastData.Summary.TotalReceivedCop.Should().Be(0);
        pdf.LastData.Summary.PendingAmountCop.Should().Be(0);
        pdf.LastData.Summary.PendingCount.Should().Be(0);
        pdf.LastData.Summary.CompletedCount.Should().Be(0);
    }

    [Fact]
    public async Task Handle_formato_invalido_lanza_validation_failed()
    {
        var reader = new FakePlatformIncomeReader();
        var pdf = new FakePlatformIncomePdfExporter();
        var handler = new ExportPlatformIncomeQueryHandler(reader, pdf, new FixedTimeProvider(DateTimeOffset.UtcNow));

        var act = () => handler.Handle(new ExportPlatformIncomeQuery(Format: "xlsx"), CancellationToken.None);

        await act.Should().ThrowAsync<ValidationFailedException>()
            .WithMessage("*xlsx*");
        pdf.Called.Should().BeFalse();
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
            new PlatformPaginationDto(1, 10, 0, 0));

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

    private sealed class FakePlatformIncomePdfExporter : IPlatformIncomePdfExporter
    {
        public bool Called { get; private set; }
        public PlatformIncomePdfReportData? LastData { get; private set; }
        public byte[] BytesToReturn { get; set; } = [0x25, 0x50, 0x44, 0x46];

        public byte[] Generate(PlatformIncomePdfReportData data)
        {
            Called = true;
            LastData = data;
            return BytesToReturn;
        }
    }

    private sealed class FixedTimeProvider(DateTimeOffset utcNow) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => utcNow;
    }
}
