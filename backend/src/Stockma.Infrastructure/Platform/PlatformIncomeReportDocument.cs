using System.Globalization;
using System.IO;
using System.Reflection;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using Stockma.Application.Platform.Income;
using Stockma.Domain.Enums;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformIncomeReportDocument(PlatformIncomePdfReportData data) : IDocument
{
    private const string FontFamilyName = "Work Sans";

    private static readonly string Navy = "#182F4F";
    private static readonly string Teal = "#337082";
    private static readonly string SoftBg = "#F8FAFC";
    private static readonly string AltRow = "#F1F5F9";
    private static readonly string Border = "#E2E8F0";
    private static readonly string TextPrimary = "#1E293B";
    private static readonly string TextMuted = "#64748B";
    private static readonly string White = "#FFFFFF";

    private static readonly byte[]? LogoBytes = LoadLogo();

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
            page.Margin(28);
            page.DefaultTextStyle(x => x.FontFamily(FontFamilyName).FontSize(9).FontColor(TextPrimary));
            page.Header().Element(ComposeHeader);
            page.Content().Element(ComposeContent);
            page.Footer().Element(ComposeFooter);
        });
    }

    private void ComposeHeader(IContainer container)
    {
        container.Column(column =>
        {
            column.Item().ShowOnce().Element(ComposeFullHeader);
            column.Item().SkipOnce().Element(ComposeCompactHeader);
        });
    }

    private void ComposeFullHeader(IContainer container)
    {
        container.Column(column =>
        {
            column.Item().Row(row =>
            {
                row.RelativeItem().Row(left =>
                {
                    if (LogoBytes is { Length: > 0 })
                    {
                        left.ConstantItem(34).AlignMiddle().Height(30).Image(LogoBytes).FitArea();
                        left.ConstantItem(10);
                    }

                    left.RelativeItem().AlignMiddle().Column(brand =>
                    {
                        brand.Item().Text("Stockma").FontSize(16).SemiBold().FontColor(Navy);
                        brand.Item().Text("Reporte de ingresos").FontSize(9).FontColor(TextMuted);
                    });
                });

                row.ConstantItem(320).AlignRight().AlignMiddle().Column(meta =>
                {
                    meta.Item().AlignRight().Text(text =>
                    {
                        text.Span("Generado: ").FontSize(8).FontColor(TextMuted);
                        text.Span(FormatGeneratedAt(ToReportTime(data.GeneratedAtUtc, data.TimeZoneId))).FontSize(8).SemiBold().FontColor(TextPrimary);
                    });
                    meta.Item().AlignRight().Text(text =>
                    {
                        text.Span("Periodo: ").FontSize(8).FontColor(TextMuted);
                        text.Span(FormatPeriod(data.Filter)).FontSize(8).FontColor(TextPrimary);
                    });
                    meta.Item().AlignRight().Text(text =>
                    {
                        text.Span("Filtros: ").FontSize(8).FontColor(TextMuted);
                        text.Span(FormatFiltersSummary(data.Filter)).FontSize(8).FontColor(TextPrimary);
                    });
                });
            });

            column.Item().PaddingTop(10).LineHorizontal(1).LineColor(Navy);
            column.Item().PaddingTop(2).LineHorizontal(0.5f).LineColor(Teal);
        });
    }

    private void ComposeCompactHeader(IContainer container)
    {
        container.PaddingBottom(8).Column(column =>
        {
            column.Item().Row(row =>
            {
                row.RelativeItem().Text(text =>
                {
                    text.Span("Stockma").FontSize(9).SemiBold().FontColor(Navy);
                    text.Span(" · Reporte de ingresos").FontSize(9).FontColor(TextMuted);
                });

                row.ConstantItem(260).AlignRight().Text(text =>
                {
                    text.Span("Periodo: ").FontSize(8).FontColor(TextMuted);
                    text.Span(FormatPeriod(data.Filter)).FontSize(8).FontColor(TextPrimary);
                });
            });

            column.Item().PaddingTop(4).LineHorizontal(0.5f).LineColor(Border);
        });
    }

    private void ComposeContent(IContainer container)
    {
        container.PaddingTop(14).Column(column =>
        {
            column.Item().Element(ComposeSummary);
            column.Item().PaddingTop(16).Element(ComposeTable);
        });
    }

    private void ComposeSummary(IContainer container)
    {
        container.Row(row =>
        {
            row.Spacing(10);
            row.RelativeItem().Element(c => SummaryCard(c, "TOTAL RECIBIDO", FormatCop(data.Summary.TotalReceivedCop)));
            row.RelativeItem().Element(c => SummaryCard(c, "PAGOS COMPLETADOS", data.Summary.CompletedCount.ToString("N0", CopNumber)));
            row.RelativeItem().Element(c => SummaryCard(c, "PENDIENTE", FormatCop(data.Summary.PendingAmountCop)));
            row.RelativeItem().Element(c => SummaryCard(c, "MOVIMIENTOS", data.Summary.MovementCount.ToString("N0", CopNumber)));
        });
    }

    private static void SummaryCard(IContainer container, string label, string value)
    {
        container
            .Border(1).BorderColor(Border)
            .Background(SoftBg)
            .Column(col =>
            {
                col.Item().Height(2).Background(Navy);
                col.Item().PaddingVertical(10).PaddingHorizontal(12).Column(content =>
                {
                    content.Item().AlignCenter().Text(label).FontSize(7).SemiBold().FontColor(TextMuted);
                    content.Item().PaddingTop(4).AlignCenter().Text(value).FontSize(14).SemiBold().FontColor(Navy);
                });
            });
    }

    private void ComposeTable(IContainer container)
    {
        container.Column(column =>
        {
            column.Item().PaddingBottom(8).Text("Movimientos").FontSize(11).SemiBold().FontColor(Navy);

            if (data.Rows.Count == 0)
            {
                column.Item().Border(1).BorderColor(Border).Background(SoftBg).Padding(16)
                    .AlignCenter().Text("No hay movimientos para los filtros aplicados.")
                    .FontSize(9).FontColor(TextMuted);
                return;
            }

            column.Item().Table(table =>
            {
                table.ColumnsDefinition(columns =>
                {
                    columns.ConstantColumn(90);
                    columns.RelativeColumn(1.4f);
                    columns.RelativeColumn(2.2f);
                    columns.RelativeColumn(1.6f);
                    columns.RelativeColumn(1.4f);
                    columns.ConstantColumn(90);
                    columns.ConstantColumn(78);
                });

                table.Header(header =>
                {
                    header.Cell().Element(HeaderCell).AlignLeft().Text("Fecha");
                    header.Cell().Element(HeaderCell).AlignLeft().Text("Tenant");
                    header.Cell().Element(HeaderCell).AlignLeft().Text("Concepto");
                    header.Cell().Element(HeaderCell).AlignLeft().Text("Método / Cuenta");
                    header.Cell().Element(HeaderCell).AlignLeft().Text("Referencia");
                    header.Cell().Element(HeaderCell).AlignLeft().Text("Monto COP");
                    header.Cell().Element(HeaderCell).AlignLeft().Text("Estado");
                });

                foreach (var (row, index) in data.Rows.Select((r, i) => (r, i)))
                {
                    var background = index % 2 == 0 ? White : AltRow;

                    table.Cell().Element(c => BodyCell(c, background)).AlignRight().Text(FormatDate(row.Date));
                    table.Cell().Element(c => BodyCell(c, background)).AlignRight().Text(row.TenantName ?? string.Empty);
                    table.Cell().Element(c => BodyCell(c, background)).AlignRight().Text(row.Concept ?? string.Empty);
                    table.Cell().Element(c => BodyCell(c, background)).AlignRight().Text(FormatMethodAccount(row.Brand, row.MaskedAccount));
                    table.Cell().Element(c => BodyCell(c, background)).AlignRight().Text(text =>
                    {
                        text.Span(row.Reference ?? string.Empty).FontSize(8).FontColor(TextMuted);
                    });
                    table.Cell().Element(c => BodyCell(c, background)).AlignRight().Text(FormatCop(row.AmountCop));
                    table.Cell().Element(c => BodyCell(c, background)).AlignRight().AlignMiddle().Element(cell => StatusBadge(cell, row.Status));
                }
            });
        });
    }

    private static IContainer HeaderCell(IContainer container)
        => container.Background(Navy).PaddingVertical(7).PaddingHorizontal(6)
            .DefaultTextStyle(x => x.FontColor(White).SemiBold().FontSize(8));

    private static IContainer BodyCell(IContainer container, string background)
        => container.Background(background).BorderBottom(1).BorderColor(Border)
            .PaddingVertical(6).PaddingHorizontal(6).AlignMiddle();

    private static void StatusBadge(IContainer container, PlatformPaymentStatus status)
    {
        var (label, fg, bg, border) = StatusStyle(status);

        container.AlignRight().AlignMiddle()
            .MinWidth(64)
            .Background(bg)
            .Border(1).BorderColor(border)
            .CornerRadius(999)
            .PaddingVertical(3).PaddingHorizontal(8)
            .AlignCenter()
            .Text(label).FontSize(7).SemiBold().FontColor(fg);
    }

    private static (string Label, string Foreground, string Background, string Border) StatusStyle(PlatformPaymentStatus status) =>
        status switch
        {
            PlatformPaymentStatus.Completed => ("Completado", Teal, "#EDF6F8", "#CFE3E8"),
            PlatformPaymentStatus.Pending => ("Pendiente", "#64748B", "#F8FAFC", "#E2E8F0"),
            PlatformPaymentStatus.Failed => ("Fallido", "#7A5A5A", "#FAF7F7", "#ECDDDD"),
            PlatformPaymentStatus.Refunded => ("Reembolsado", Navy, "#F1F5F9", "#D7E1EA"),
            _ => (status.ToString(), TextMuted, SoftBg, Border)
        };

    private void ComposeFooter(IContainer container)
    {
        container.PaddingTop(8).Row(row =>
        {
            row.RelativeItem().Text(text =>
            {
                text.Span("Stockma").FontSize(8).SemiBold().FontColor(Navy);
                text.Span(" · Ingresos  generados").FontSize(8).FontColor(TextMuted);
                text.Span("   |   ").FontSize(8).FontColor(Border);
                text.Span($"{data.Rows.Count.ToString("N0", CopNumber)} movimientos").FontSize(8).FontColor(TextMuted);
            });

            row.ConstantItem(120).AlignRight().Text(text =>
            {
                text.Span("Página ").FontSize(8).FontColor(TextMuted);
                text.CurrentPageNumber().FontSize(8).SemiBold().FontColor(Navy);
                text.Span(" de ").FontSize(8).FontColor(TextMuted);
                text.TotalPages().FontSize(8).SemiBold().FontColor(Navy);
            });
        });
    }

    private static string FormatCop(long amountCop) => $"${amountCop.ToString("N0", CopNumber)} COP";

    private static readonly string[] MonthsEs = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    private static string FormatDate(DateTimeOffset value) => value.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture);

    private static string FormatGeneratedAt(DateTimeOffset value)
    {
        var month = value.Month >= 1 && value.Month <= 12 ? MonthsEs[value.Month - 1] : value.Month.ToString(CultureInfo.InvariantCulture);
        var hour = value.Hour % 12;
        if (hour == 0) hour = 12;
        var ampm = value.Hour >= 12 ? "PM" : "AM";
        return $"{value.Day} de {month} {value.Year} / {hour}:{value.Minute:00} {ampm}";
    }

    private static DateTimeOffset ToReportTime(DateTimeOffset utc, string? timeZoneId)
    {
        if (!string.IsNullOrWhiteSpace(timeZoneId))
        {
            try
            {
                var tz = TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
                return TimeZoneInfo.ConvertTime(utc, tz);
            }
            catch (TimeZoneNotFoundException)
            {
            }
            catch (InvalidTimeZoneException)
            {
            }
        }

        try
        {
            var colombia = TimeZoneInfo.FindSystemTimeZoneById("SA Pacific Standard Time");
            return TimeZoneInfo.ConvertTime(utc, colombia);
        }
        catch (TimeZoneNotFoundException)
        {
        }
        catch (InvalidTimeZoneException)
        {
        }

        return TimeZoneInfo.ConvertTime(utc, TimeZoneInfo.Local);
    }

    private static string FormatLongDate(DateTimeOffset value)
    {
        var d = value.ToUniversalTime();
        var month = d.Month >= 1 && d.Month <= 12 ? MonthsEs[d.Month - 1] : d.Month.ToString(CultureInfo.InvariantCulture);
        return $"{d.Day} de {month} {d.Year}";
    }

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
            var from = filter.From.HasValue ? FormatLongDate(filter.From.Value) : "inicio";
            var to = filter.To.HasValue ? FormatLongDate(filter.To.Value) : "hoy";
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

    private static string FormatFiltersSummary(PlatformIncomeFilter filter)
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

        if (parts.Count == 0)
        {
            return "Sin filtros adicionales";
        }

        return string.Join(" · ", parts);
    }

    private static byte[]? LoadLogo()
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Stockma.Infrastructure.Assets.Images.Stockma_logo.png");
        if (stream is null)
        {
            return null;
        }

        using var memory = new MemoryStream();
        stream.CopyTo(memory);
        return memory.ToArray();
    }
}
