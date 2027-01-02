namespace Stockma.Application.Platform;

public sealed record PlatformPaginationDto(int Page, int PageSize, int TotalItems, int TotalPages);
