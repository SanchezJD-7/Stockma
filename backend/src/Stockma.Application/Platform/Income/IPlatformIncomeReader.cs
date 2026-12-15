namespace Stockma.Application.Platform.Income;

public interface IPlatformIncomeReader
{
    Task<PlatformIncomeResult> GetIncomeAsync(PlatformIncomeFilter filter, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PlatformIncomeItemDto>> GetIncomeExportRowsAsync(PlatformIncomeFilter filter, CancellationToken cancellationToken = default);
}
