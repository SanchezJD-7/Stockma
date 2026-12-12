using Stockma.Application.Platform.Tenants;
using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Dashboard;

public sealed record PlatformDashboardDto(
    TenantSummaryDto TenantSummary,
    IReadOnlyList<RecentTenantDto> RecentTenants,
    IReadOnlyList<object> RecentActivity);

public sealed record TenantSummaryDto(int Total, int Active, int Trial, int Suspended);

public sealed record RecentTenantDto(
    Guid Id,
    string Name,
    string? Plan,
    TenantStatus Status,
    string? BusinessType,
    PlatformTenantDetailsDto Details);
