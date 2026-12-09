using System.IdentityModel.Tokens.Jwt;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Stockma.Application.Identity;
using Stockma.Application.Identity.Queries;
using Stockma.Application.Platform.Dashboard;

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

    private Guid GetUserIdFromClaims()
    {
        var sub = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        return Guid.TryParse(sub, out var userId)
            ? userId
            : throw new UnauthorizedAccessException("El token no trae un sub vǭlido.");
    }
}
