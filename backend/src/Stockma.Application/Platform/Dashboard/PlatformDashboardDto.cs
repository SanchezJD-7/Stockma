using Stockma.Application.Platform.Tenants;
using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Dashboard;

public sealed record PlatformDashboardDto(
    TenantSummaryDto TenantSummary,
    IReadOnlyList<RecentTenantDto> RecentTenants,
    IReadOnlyList<PlatformDashboardActivityDto> RecentActivity);

public sealed record PlatformDashboardActivityDto(Guid Id, string Action, string Detail, string TenantName, DateTimeOffset At, string? Actor, string Icon);

public sealed record TenantSummaryDto(int Total, int Active, int Trial, int Suspended);

public sealed record RecentTenantDto(
    Guid Id,
    string Name,
    string? Plan,
    TenantStatus Status,
    string? BusinessType,
    PlatformTenantDetailsDto Details);
