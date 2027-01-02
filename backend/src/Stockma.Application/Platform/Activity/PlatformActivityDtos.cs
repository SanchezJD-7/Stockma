namespace Stockma.Application.Platform.Activity;

public sealed record PlatformActivityResult(IReadOnlyList<PlatformActivityItemDto> Items, PlatformPaginationDto Pagination);

public sealed record PlatformActivityItemDto(
    Guid Id,
    Guid TenantId,
    string TenantName,
    string Action,
    string Detail,
    string Actor,
    string Icon,
    DateTimeOffset OccurredAt);

public sealed record PlatformActivityFilter(
    string? Search,
    DateTimeOffset? DateFrom,
    DateTimeOffset? DateTo,
    int Page,
    int PageSize);
