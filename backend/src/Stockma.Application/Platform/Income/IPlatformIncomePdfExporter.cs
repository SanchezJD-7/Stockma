namespace Stockma.Application.Platform.Income;

public interface IPlatformIncomePdfExporter
{
    byte[] Generate(PlatformIncomePdfReportData data);
}

public sealed record PlatformIncomePdfReportData(
    DateTimeOffset GeneratedAtUtc,
    PlatformIncomeFilter Filter,
    PlatformIncomeSummaryDto Summary,
    IReadOnlyList<PlatformIncomeItemDto> Rows,
    string? TimeZoneId = null);
