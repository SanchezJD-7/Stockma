using Stockma.Domain.Enums;

namespace Stockma.Application.Platform.Tenants;

public sealed record PlatformTenantsResult(IReadOnlyList<PlatformTenantListItemDto> Items, PlatformTenantsPaginationDto Pagination, PlatformTenantsChartsDto Charts);

public sealed record PlatformTenantListItemDto(Guid Id, string Name, TenantStatus Status, string? Plan, string? BusinessType, PlatformTenantDetailsDto Details);

public sealed record PlatformTenantDetailsDto(
    string? City,
    string? ContactPhone,
    string? AdminName,
    string? AdminEmail,
    int UsersCount,
    decimal GeneratedRevenue,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    DateTimeOffset? LastActivityAt);

public sealed record PlatformTenantsPaginationDto(int Page, int PageSize, int TotalItems, int TotalPages);

public sealed record PlatformTenantsChartsDto(
    IReadOnlyList<PlatformTenantChartPointDto> ByStatus,
    IReadOnlyList<PlatformTenantChartPointDto> ByPlan,
    IReadOnlyList<PlatformTenantChartPointDto> ByBusinessType);

public sealed record PlatformTenantChartPointDto(string Label, int Count);

public sealed record PlatformTenantsFilter(
    string? Search,
    string? Sort,
    IReadOnlyList<string> BusinessTypes,
    IReadOnlyList<TenantStatus> Statuses,
    IReadOnlyList<string> Plans,
    DateTimeOffset? From,
    DateTimeOffset? To,
    int Page,
    int PageSize);
