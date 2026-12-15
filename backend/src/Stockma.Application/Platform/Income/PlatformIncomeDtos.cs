using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Income;

public sealed record PlatformIncomeResult(
    PlatformIncomeSummaryDto Summary,
    IReadOnlyList<PlatformIncomeItemDto> Items,
    PlatformIncomeChartsDto Charts,
    PlatformIncomePaginationDto Pagination);

public sealed record PlatformIncomeSummaryDto(
    long TotalReceivedCop,
    int CompletedCount,
    long PendingAmountCop,
    int PendingCount,
    int MovementCount);

public sealed record PlatformIncomeItemDto(
    Guid Id,
    Guid TenantId,
    string TenantName,
    DateTimeOffset Date,
    string Concept,
    PlatformPaymentMethod Method,
    string? Brand,
    string? MaskedAccount,
    string Reference,
    long AmountCop,
    PlatformPaymentStatus Status);

public sealed record PlatformIncomeChartsDto(
IReadOnlyList<PlatformIncomeEvolutionPointDto> Evolution,
    IReadOnlyList<PlatformIncomeMethodPointDto> ByMethod,
    IReadOnlyList<PlatformIncomeStatusPointDto> ByStatus);

public sealed record PlatformIncomeEvolutionPointDto(DateTimeOffset Date, long AmountCop);

public sealed record PlatformIncomeMethodPointDto(string Label, long AmountCop);

public sealed record PlatformIncomeStatusPointDto(string Label, int Count);

public sealed record PlatformIncomePaginationDto(int Page, int PageSize, int TotalItems, int TotalPages);

public sealed record PlatformIncomeFilter(
    string? Search,
    IReadOnlyList<PlatformPaymentStatus> Statuses,
    IReadOnlyList<PlatformPaymentMethod> Methods,
    string Period,
    DateTimeOffset? From,
    DateTimeOffset? To,
    int Page,
    int PageSize);
