using MediatR;

namespace Stockma.Application.Platform.Dashboard;

public sealed record GetPlatformOwnerDashboardQuery : IRequest<PlatformDashboardDto>;

public sealed class GetPlatformOwnerDashboardQueryHandler(
    IPlatformDashboardReader reader,
    TimeProvider timeProvider) : IRequestHandler<GetPlatformOwnerDashboardQuery, PlatformDashboardDto>
{
    private static readonly TimeSpan RecentWindow = TimeSpan.FromDays(30);

    public async Task<PlatformDashboardDto> Handle(GetPlatformOwnerDashboardQuery request, CancellationToken cancellationToken)
    {
        var utcNow = timeProvider.GetUtcNow();
        var createdSinceUtc = utcNow.Subtract(RecentWindow);

        var summary = await reader.GetTenantSummaryAsync(cancellationToken);
        var recentTenants = await reader.GetRecentTenantsAsync(createdSinceUtc, cancellationToken);
        var recentActivity = await reader.GetRecentActivityAsync(20, cancellationToken);

        return new PlatformDashboardDto(summary, recentTenants, recentActivity);
    }
}
