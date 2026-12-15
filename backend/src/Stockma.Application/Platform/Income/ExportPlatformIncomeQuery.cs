using System.Globalization;
using System.Text;
using MediatR;
using Stockma.Domain.Enums;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Platform.Income;

public sealed record ExportPlatformIncomeQuery(
    string? Search = null,
    IReadOnlyList<PlatformPaymentStatus>? Statuses = null,
    IReadOnlyList<PlatformPaymentMethod>? Methods = null,
    string? Period = null,
    DateTimeOffset? From = null,
    DateTimeOffset? To = null,
    string Format = "csv",
    string? FileName = null,
    string? TimeZone = null) : IRequest<PlatformIncomeExportFile>;

public sealed record PlatformIncomeExportFile(string ContentType, string FileName, byte[] Content);

public sealed class ExportPlatformIncomeQueryHandler(
    IPlatformIncomeReader reader,
    IPlatformIncomePdfExporter pdfExporter,
    TimeProvider timeProvider) : IRequestHandler<ExportPlatformIncomeQuery, PlatformIncomeExportFile>
{
    private static readonly string[] CsvHeaders = ["Fecha", "Tenant", "Concepto", "Método/Cuenta", "Referencia", "Monto COP", "Estado"];

    public async Task<PlatformIncomeExportFile> Handle(ExportPlatformIncomeQuery request, CancellationToken cancellationToken)
    {
        var normalizedFormat = (request.Format ?? "csv").Trim().ToLowerInvariant();
        if (normalizedFormat is not ("csv" or "pdf"))
        {
            throw new ValidationFailedException(
                $"Formato de exportación '{request.Format}' no soportado. Formatos permitidos: csv, pdf.");
        }

        var filter = PlatformIncomeFilterFactory.Create(
            search: request.Search,
            statuses: request.Statuses,
            methods: request.Methods,
            period: request.Period,
            from: request.From,
            to: request.To,
            page: 1,
            pageSize: 10,
            timeProvider: timeProvider,
            paginate: false);

        var rows = await reader.GetIncomeExportRowsAsync(filter, cancellationToken);
        var generatedAtUtc = timeProvider.GetUtcNow();
        var dateToken = generatedAtUtc.ToString("yyyyMMdd", CultureInfo.InvariantCulture);
        var baseName = SanitizeFileName(request.FileName, $"income-{dateToken}");

        if (normalizedFormat == "pdf")
        {
            var summary = BuildSummary(rows);
            var pdfBytes = pdfExporter.Generate(new PlatformIncomePdfReportData(generatedAtUtc, filter, summary, rows, request.TimeZone));
            return new PlatformIncomeExportFile("application/pdf", $"{baseName}.pdf", pdfBytes);
        }

        var csvBytes = BuildCsv(rows);
        return new PlatformIncomeExportFile("text/csv; charset=utf-8", $"{baseName}.csv", csvBytes);
    }

    private static PlatformIncomeSummaryDto BuildSummary(IReadOnlyList<PlatformIncomeItemDto> rows)
    {
        long totalReceivedCop = 0;
        var completedCount = 0;
        long pendingAmountCop = 0;
        var pendingCount = 0;

        foreach (var row in rows)
        {
            if (row.Status == PlatformPaymentStatus.Completed)
            {
                totalReceivedCop += row.AmountCop;
                completedCount++;
            }
            else if (row.Status == PlatformPaymentStatus.Pending)
            {
                pendingAmountCop += row.AmountCop;
                pendingCount++;
            }
        }

        return new PlatformIncomeSummaryDto(
            TotalReceivedCop: totalReceivedCop,
            CompletedCount: completedCount,
            PendingAmountCop: pendingAmountCop,
            PendingCount: pendingCount,
            MovementCount: rows.Count);
    }

    private static byte[] BuildCsv(IReadOnlyList<PlatformIncomeItemDto> rows)
    {
        var sb = new StringBuilder();
        AppendLine(sb, CsvHeaders);

        foreach (var row in rows)
        {
            AppendLine(sb,
            [
                row.Date.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture),
                row.TenantName,
                row.Concept,
                FormatMethodAccount(row.Brand, row.MaskedAccount),
                row.Reference,
                row.AmountCop.ToString(CultureInfo.InvariantCulture),
                row.Status.ToString()
            ]);
        }

        return [.. Encoding.UTF8.GetPreamble(), .. Encoding.UTF8.GetBytes(sb.ToString())];
    }

    private static string FormatMethodAccount(string? brand, string? maskedAccount)
        => string.Join(' ', new[] { brand, maskedAccount }.Where(x => !string.IsNullOrWhiteSpace(x))).Trim();

    private static void AppendLine(StringBuilder sb, IReadOnlyList<string> values)
    {
        for (var i = 0; i < values.Count; i++)
        {
            if (i > 0)
            {
                sb.Append(',');
            }

            sb.Append(Escape(values[i]));
        }

        sb.AppendLine();
    }

    private static string Escape(string? value)
    {
        var safe = value ?? string.Empty;
        if (safe.Contains(',') || safe.Contains('"') || safe.Contains('\n') || safe.Contains('\r'))
        {
            return $"\"{safe.Replace("\"", "\"\"")}\"";
        }

        return safe;
    }

    private static string SanitizeFileName(string? value, string fallback)
    {
        var name = (value ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return fallback;
        }

        name = Path.GetFileNameWithoutExtension(name);
        var invalid = Path.GetInvalidFileNameChars();
        var sb = new StringBuilder(name.Length);
        foreach (var ch in name)
        {
            if (char.IsWhiteSpace(ch) || ch == '_' || Array.IndexOf(invalid, ch) >= 0)
            {
                sb.Append('-');
            }
            else
            {
                sb.Append(ch);
            }
        }

        var sanitized = sb.ToString().Trim('-');
        while (sanitized.Contains("--", StringComparison.Ordinal))
        {
            sanitized = sanitized.Replace("--", "-", StringComparison.Ordinal);
        }

        return string.IsNullOrWhiteSpace(sanitized) ? fallback : sanitized;
    }
}
