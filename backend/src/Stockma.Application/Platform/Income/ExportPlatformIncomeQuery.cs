using System.Globalization;
using System.Text;
using MediatR;
using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Income;

public sealed record ExportPlatformIncomeQuery(
    string? Search = null,
    IReadOnlyList<PlatformPaymentStatus>? Statuses = null,
    IReadOnlyList<PlatformPaymentMethod>? Methods = null,
    string? Period = null,
    DateTimeOffset? From = null,
    DateTimeOffset? To = null,
    string Format = "csv") : IRequest<PlatformIncomeExportFile>;

public sealed record PlatformIncomeExportFile(string ContentType, string FileName, byte[] Content);

public sealed class ExportPlatformIncomeQueryHandler(
    IPlatformIncomeReader reader,
    TimeProvider timeProvider) : IRequestHandler<ExportPlatformIncomeQuery, PlatformIncomeExportFile>
{
    private static readonly string[] CsvHeaders = ["Fecha", "Tenant", "Concepto", "Método/Cuenta", "Referencia", "Monto COP", "Estado"];

    public async Task<PlatformIncomeExportFile> Handle(ExportPlatformIncomeQuery request, CancellationToken cancellationToken)
    {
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
        var content = BuildCsv(rows);
        var date = timeProvider.GetUtcNow().ToString("yyyyMMdd", CultureInfo.InvariantCulture);

        return new PlatformIncomeExportFile(ContentType: "text/csv; charset=utf-8", FileName: $"income-{date}.csv", Content: content);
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

        return Encoding.UTF8.GetBytes(sb.ToString());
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
}
