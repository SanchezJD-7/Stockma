using System.IdentityModel.Tokens.Jwt;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Stockma.Application.Identity;
using Stockma.Application.Identity.Queries;
using Stockma.Application.Platform.Activity;
using Stockma.Application.Platform.Dashboard;
using Stockma.Application.Platform.Income;
using Stockma.Application.Platform.Tenants;
using Stockma.Application.Platform.Users;
using Stockma.Domain.Enums;

namespace Stockma.Api.Controllers;

[ApiController]
[Route("api/platform")]
[Authorize(Policy = AuthorizationPolicies.PlatformOwner)]
public sealed class PlatformController(ISender sender) : ControllerBase
{
    [HttpGet("profile")]
    public async Task<ActionResult<PlatformOwnerProfileDto>> GetProfile(CancellationToken cancellationToken)
    {
        var userId = GetUserIdFromClaims();
        var profile = await sender.Send(new GetPlatformOwnerProfileQuery(userId), cancellationToken);
        return Ok(profile);
    }

    [HttpGet("dashboard")]
    public async Task<ActionResult<PlatformDashboardDto>> GetDashboard(CancellationToken cancellationToken)
    {
        var dashboard = await sender.Send(new GetPlatformOwnerDashboardQuery(), cancellationToken);
        return Ok(dashboard);
    }

    [HttpGet("tenants")]
    public async Task<ActionResult<PlatformTenantsResult>> GetTenants(
        [FromQuery] string? search,
        [FromQuery] string? q,
        [FromQuery] string? sort,
        [FromQuery] string[]? businessType,
        [FromQuery] TenantStatus[]? status,
        [FromQuery] string[]? plan,
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        var result = await sender.Send(
            new GetPlatformTenantsQuery(
                Search: string.IsNullOrWhiteSpace(search) ? q : search,
                Sort: sort,
                BusinessTypes: businessType,
                Statuses: status,
                Plans: plan,
                From: from,
                To: to,
                Page: page,
                PageSize: pageSize),
            cancellationToken);

        return Ok(result);
    }

    [HttpGet("income")]
    public async Task<ActionResult<PlatformIncomeResult>> GetIncome(
        [FromQuery] string? search,
        [FromQuery] PlatformPaymentStatus[]? status,
        [FromQuery] PlatformPaymentMethod[]? method,
        [FromQuery] string? period,
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        var result = await sender.Send(
            new GetPlatformIncomeQuery(
                Search: search,
                Statuses: status,
                Methods: method,
                Period: period,
                From: from,
                To: to,
                Page: page,
                PageSize: pageSize),
            cancellationToken);

        return Ok(result);
    }

    [HttpGet("users")]
    public async Task<ActionResult<PlatformUsersResult>> GetUsers(
        [FromQuery] Guid tenantId,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        var result = await sender.Send(
            new GetPlatformUsersQuery(tenantId, search, page, pageSize),
            cancellationToken);

        return Ok(result);
    }

    [HttpGet("activity")]
    public async Task<ActionResult<PlatformActivityResult>> GetActivity(
        [FromQuery] string? search,
        [FromQuery] DateTimeOffset? dateFrom,
        [FromQuery] DateTimeOffset? dateTo,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        var result = await sender.Send(
            new GetPlatformActivityQuery(search, dateFrom, dateTo, page, pageSize),
            cancellationToken);

        return Ok(result);
    }

    [HttpGet("users/{userId:guid}/status-history")]
    public async Task<ActionResult<PlatformUserStatusHistoryResult>> GetUserStatusHistory(
        [FromRoute] Guid userId,
        [FromQuery] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var result = await sender.Send(new GetPlatformUserStatusHistoryQuery(tenantId, userId), cancellationToken);
        if (result is null)
        {
            return NotFound();
        }

        return Ok(result);
    }

    [HttpGet("income/export")]
    public async Task<IActionResult> ExportIncome(
        [FromQuery] string? search,
        [FromQuery] PlatformPaymentStatus[]? status,
        [FromQuery] PlatformPaymentMethod[]? method,
        [FromQuery] string? period,
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to,
        [FromQuery] string format = "csv",
        [FromQuery] string? fileName = null,
        [FromQuery] string? tz = null,
        CancellationToken cancellationToken = default)
    {
        var file = await sender.Send(
            new ExportPlatformIncomeQuery(
                Search: search,
                Statuses: status,
                Methods: method,
                Period: period,
                From: from,
                To: to,
                Format: format,
                FileName: fileName,
                TimeZone: tz),
            cancellationToken);

        return File(file.Content, file.ContentType, file.FileName);
    }

    private Guid GetUserIdFromClaims()
    {
        var sub = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        return Guid.TryParse(sub, out var userId)
            ? userId
            : throw new UnauthorizedAccessException("El token no trae un sub vǭlido.");
    }
}
