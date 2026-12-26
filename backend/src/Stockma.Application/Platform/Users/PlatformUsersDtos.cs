using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Users;

public sealed record PlatformUsersResult(IReadOnlyList<PlatformUserListItemDto> Items, PlatformUsersPaginationDto Pagination);

public sealed record PlatformUserListItemDto(
    Guid Id,
    Guid TenantId,
    string Name,
    string Email,
    string Role,
    UserStatus Status,
    DateTimeOffset? LastAccessAt,
    DateTimeOffset CreatedAt,
    DateTimeOffset? SuspendedAt);

public sealed record PlatformUsersPaginationDto(int Page, int PageSize, int TotalItems, int TotalPages);

public sealed record PlatformUsersFilter(Guid TenantId, string? Search, int Page, int PageSize);
