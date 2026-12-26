namespace Stockma.Application.Platform.Users;

public interface IPlatformUserReader
{
    Task<PlatformUsersResult> GetUsersAsync(PlatformUsersFilter filter, CancellationToken cancellationToken = default);
    Task<PlatformUserStatusHistoryResult?> GetUserStatusHistoryAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken = default);
}
