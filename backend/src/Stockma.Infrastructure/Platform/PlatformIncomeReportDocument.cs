using System.Globalization;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using Stockma.Application.Platform.Income;
using Stockma.Domain.Enums;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformIncomeReportDocument(PlatformIncomePdfReportData data) : IDocument
{
    private const string FontFamilyName = "Work Sans";

    private static readonly NumberFormatInfo CopNumber = new()
    {
        NumberGroupSeparator = ".",
        NumberDecimalSeparator = ",",
        NumberDecimalDigits = 0
    };

    public DocumentMetadata GetMetadata() => DocumentMetadata.Default;

    public void Compose(IDocumentContainer container)
    {
        container.Page(page =>
        {
            page.Size(PageSizes.A4.Landscape());
            page.Margin(24);
            page.DefaultTextStyle(x => x.FontFamily(FontFamilyName).FontSize(9));
            page.Header().Element(ComposeHeader);
            page.Content().Element(ComposeContent);
            page.Footer().Element(ComposeFooter);
        });
    }

    private void ComposeHeader(IContainer container)
    {
        container.Column(column =>
        {
            column.Item().Row(row =>
            {
                row.RelativeItem().Column(col =>
                {
                    col.Item().Text("Reporte de ingresos").FontSize(18).SemiBold().FontColor(Colors.Blue.Darken2);
                    col.Item().Text("Stockma - Plataforma owner").FontSize(9).FontColor(Colors.Grey.Darken1);
                });

                row.ConstantItem(260).AlignRight().Column(col =>
                {
                    col.Item().AlignRight().Text($"Generado: {FormatDate(data.GeneratedAtUtc)}").FontSize(9);
                    col.Item().AlignRight().Text($"Periodo: {FormatPeriod(data.Filter)}").FontSize(9).FontColor(Colors.Grey.Darken2);
                });
            });

            column.Item().PaddingTop(4).LineHorizontal(1).LineColor(Colors.Grey.Lighten2);
            column.Item().PaddingTop(4).Text(FormatFilters(data.Filter)).FontSize(8).FontColor(Colors.Grey.Darken1);
        });
    }

    private void ComposeContent(IContainer container)
    {
        container.PaddingTop(10).Column(column =>
        {
            column.Item().Element(ComposeSummary);
            column.Item().PaddingTop(10).Element(ComposeTable);
        });
    }

    private void ComposeSummary(IContainer container)
    {
        container.Row(row =>
        {
            row.Spacing(8);
            row.RelativeItem().Element(c => SummaryCard(c, "Total recibido", FormatCop(data.Summary.TotalReceivedCop), Colors.Green.Darken2));
            row.RelativeItem().Element(c => SummaryCard(c, "Pagos completados", data.Summary.CompletedCount.ToString("N0", CopNumber), Colors.Blue.Darken2));
            row.RelativeItem().Element(c => SummaryCard(c, "Pendiente", FormatCop(data.Summary.PendingAmountCop), Colors.Orange.Darken2));
            row.RelativeItem().Element(c => SummaryCard(c, "Movimientos", data.Summary.MovementCount.ToString("N0", CopNumber), Colors.Grey.Darken3));
        });
    }

    private static void SummaryCard(IContainer container, string label, string value, string valueColor)
    {
        container.Border(1).BorderColor(Colors.Grey.Lighten2).Background(Colors.Grey.Lighten5).Padding(8).Column(col =>
        {
            col.Item().Text(label).FontSize(8).FontColor(Colors.Grey.Darken2);
            col.Item().Text(value).FontSize(13).SemiBold().FontColor(valueColor);
        });
    }

    private void ComposeTable(IContainer container)
    {
        container.Column(column =>
        {
            column.Item().PaddingBottom(4).Text("Movimientos").FontSize(11).SemiBold();

            if (data.Rows.Count == 0)
            {
                column.Item().Border(1).BorderColor(Colors.Grey.Lighten2).Padding(12)
                    .AlignCenter().Text("No hay movimientos para los filtros aplicados.")
                    .FontSize(9).FontColor(Colors.Grey.Darken1);
                return;
            }

            column.Item().Table(table =>
            {
                table.ColumnsDefinition(columns =>
                {
                    columns.ConstantColumn(95);
                    columns.RelativeColumn(2);
                    columns.RelativeColumn(2);
                    columns.RelativeColumn(2);
                    columns.RelativeColumn(2);
                    columns.ConstantColumn(85);
                    columns.ConstantColumn(70);
                });

                table.Header(header =>
                {
                    header.Cell().Element(HeaderCell).Text("Fecha");
                    header.Cell().Element(HeaderCell).Text("Tenant");
                    header.Cell().Element(HeaderCell).Text("Concepto");
                    header.Cell().Element(HeaderCell).Text("Método/Cuenta");
                    header.Cell().Element(HeaderCell).Text("Referencia");
                    header.Cell().Element(HeaderCell).AlignRight().Text("Monto COP");
                    header.Cell().Element(HeaderCell).Text("Estado");
                });

                foreach (var (row, index) in data.Rows.Select((r, i) => (r, i)))
                {
                    var background = index % 2 == 0 ? Colors.White : Colors.Grey.Lighten5;

                    table.Cell().Element(c => BodyCell(c, background)).Text(FormatDate(row.Date));
                    table.Cell().Element(c => BodyCell(c, background)).Text(row.TenantName ?? string.Empty);
                    table.Cell().Element(c => BodyCell(c, background)).Text(row.Concept ?? string.Empty);
                    table.Cell().Element(c => BodyCell(c, background)).Text(FormatMethodAccount(row.Brand, row.MaskedAccount));
                    table.Cell().Element(c => BodyCell(c, background)).Text(row.Reference ?? string.Empty);
                    table.Cell().Element(c => BodyCell(c, background)).AlignRight().Text(FormatCop(row.AmountCop));
                    table.Cell().Element(c => BodyCell(c, background)).Text(FormatStatus(row.Status));
                }
            });
        });
    }

    private static IContainer HeaderCell(IContainer container)
        => container.Background(Colors.Blue.Darken2).PaddingVertical(4).PaddingHorizontal(4)
            .DefaultTextStyle(x => x.FontColor(Colors.White).SemiBold().FontSize(8));

    private static IContainer BodyCell(IContainer container, string background)
        => container.Background(background).BorderBottom(1).BorderColor(Colors.Grey.Lighten3)
            .PaddingVertical(3).PaddingHorizontal(4);

    private void ComposeFooter(IContainer container)
    {
        container.Row(row =>
        {
            row.RelativeItem().Text(text =>
            {
                text.Span("Stockma - Ingresos owner").FontSize(8).FontColor(Colors.Grey.Darken1);
                text.Span("  |  ").FontSize(8).FontColor(Colors.Grey.Lighten1);
                text.Span($"Movimientos exportados: {data.Rows.Count.ToString("N0", CopNumber)}").FontSize(8).FontColor(Colors.Grey.Darken1);
            });

            row.ConstantItem(120).AlignRight().Text(text =>
            {
                text.Span("Página ").FontSize(8).FontColor(Colors.Grey.Darken1);
                text.CurrentPageNumber().FontSize(8).FontColor(Colors.Grey.Darken1);
                text.Span(" de ").FontSize(8).FontColor(Colors.Grey.Darken1);
                text.TotalPages().FontSize(8).FontColor(Colors.Grey.Darken1);
            });
        });
    }

    private static string FormatCop(long amountCop) => $"$ {amountCop.ToString("N0", CopNumber)} COP";

    private static string FormatDate(DateTimeOffset value) => value.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture);

    private static string FormatMethodAccount(string? brand, string? maskedAccount)
        => string.Join(' ', new[] { brand, maskedAccount }.Where(x => !string.IsNullOrWhiteSpace(x))).Trim();

    private static string FormatStatus(PlatformPaymentStatus status) => status switch
    {
        PlatformPaymentStatus.Completed => "Completado",
        PlatformPaymentStatus.Pending => "Pendiente",
        PlatformPaymentStatus.Failed => "Fallido",
        PlatformPaymentStatus.Refunded => "Reembolsado",
        _ => status.ToString()
    };

    private static string FormatPeriod(PlatformIncomeFilter filter)
    {
        if (filter.From.HasValue || filter.To.HasValue)
        {
            var from = filter.From.HasValue ? FormatDate(filter.From.Value) : "inicio";
            var to = filter.To.HasValue ? FormatDate(filter.To.Value) : "hoy";
            return $"{from} - {to}";
        }

        return filter.Period switch
        {
            "last_week" => "Última semana",
            "last_month" => "Último mes",
            "last_3_months" => "Últimos 3 meses",
            "last_6_months" => "Último semestre",
            _ => "Todo el historial"
        };
    }

    private static string FormatFilters(PlatformIncomeFilter filter)
    {
        var parts = new List<string>();

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            parts.Add($"Búsqueda: {filter.Search}");
        }

        if (filter.Statuses.Count > 0)
        {
            parts.Add($"Estados: {string.Join(", ", filter.Statuses.Select(FormatStatus))}");
        }

        if (filter.Methods.Count > 0)
        {
            parts.Add($"Métodos: {string.Join(", ", filter.Methods.Select(m => m == PlatformPaymentMethod.Card ? "Tarjeta" : "Transferencia"))}");
        }

        parts.Add($"Periodo: {FormatPeriod(filter)}");
        return $"Filtros aplicados: {string.Join(" | ", parts)}";
    }
}