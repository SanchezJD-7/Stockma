using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Users;

public sealed record PlatformUserStatusHistoryResult(Guid UserId, IReadOnlyList<PlatformUserStatusHistoryItemDto> Items);

public sealed record PlatformUserStatusHistoryItemDto(
    UserStatus? FromStatus,
    UserStatus ToStatus,
    DateTimeOffset OccurredAt,
    string Reason,
    string ActorName);
