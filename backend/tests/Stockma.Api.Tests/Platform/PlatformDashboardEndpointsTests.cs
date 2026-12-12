using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Stockma.Application.Common;
using Stockma.Application.Identity;
using Stockma.Domain.Enums;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Api.Tests;

public class PlatformDashboardEndpointsTests(StockmaApiFactory factory) : IClassFixture<StockmaApiFactory>
{
    private const string TenantHeader = "X-Tenant-ID";
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private async Task<Guid> SeedTenantAsync(
        string name,
        TenantStatus status,
        DateTimeOffset createdAt,
        string? plan = null)
    {
        var tenantId = Guid.NewGuid();

        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);

        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenants (id, name, status, created_at, plan) VALUES ({tenantId}, {name}, {(int)status}, {createdAt}, {plan}) ON CONFLICT DO NOTHING");
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenant_settings (tenant_id, max_trusted_devices, green_months, yellow_months, next_sku_number) VALUES ({tenantId}, 2, 6, 3, 1) ON CONFLICT DO NOTHING");

        return tenantId;
    }

    private async Task<Guid> SeedOwnerUserAsync(Guid tenantId, string email = "owner@stockma.local")
    {
        var userId = Guid.NewGuid();

        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0)");

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {PlatformRoles.PlatformOwner.ToUpperInvariant()}");

        return userId;
    }

    [Fact]
    public async Task GetDashboard_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync("Tenant Auth", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync("/api/platform/dashboard");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetDashboard_con_rol_tenant_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync("Tenant No Owner", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync("/api/platform/dashboard");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetDashboard_owner_retorna_contrato_con_conteos_y_recientes_del_ultimo_mes()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Tenant", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-2), "Enterprise");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-dashboard@stockma.local");

        var recentTrial = await SeedTenantAsync("Farmacia Norte", TenantStatus.Trial, DateTimeOffset.UtcNow.AddDays(-5), "Basic");
        var recentSuspended = await SeedTenantAsync("Drogueria Centro", TenantStatus.Suspended, DateTimeOffset.UtcNow.AddDays(-1), "Pro");
        var oldActive = await SeedTenantAsync("Tienda Vieja", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-45), "Basic");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/dashboard");

        response.StatusCode.Should().Be(HttpStatusCode.OK);

        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        var summary = payload.GetProperty("tenantSummary");
        summary.GetProperty("total").GetInt32().Should().Be(4);
        summary.GetProperty("active").GetInt32().Should().Be(2);
        summary.GetProperty("trial").GetInt32().Should().Be(1);
        summary.GetProperty("suspended").GetInt32().Should().Be(1);

        payload.GetProperty("recentActivity").GetArrayLength().Should().Be(0);

        var recentTenants = payload.GetProperty("recentTenants");
        recentTenants.GetArrayLength().Should().Be(3);

        var recentIds = recentTenants.EnumerateArray().Select(x => x.GetProperty("id").GetGuid()).ToList();
        recentIds.Should().ContainInOrder(recentSuspended, ownerTenantId, recentTrial);
        recentIds.Should().NotContain(oldActive);

        var first = recentTenants[0];
        first.GetProperty("name").GetString().Should().Be("Drogueria Centro");
        first.GetProperty("plan").GetString().Should().Be("Pro");
        first.GetProperty("status").GetString().Should().Be("Suspended");
        first.TryGetProperty("businessType", out _).Should().BeTrue();
        var details = first.GetProperty("details");
        details.GetProperty("usersCount").GetInt32().Should().BeGreaterThanOrEqualTo(0);
        details.GetProperty("generatedRevenue").GetDecimal().Should().Be(0m);
        details.TryGetProperty("createdAt", out var createdAt).Should().BeTrue();
        createdAt.ValueKind.Should().Be(JsonValueKind.String);
        details.TryGetProperty("lastActivityAt", out _).Should().BeTrue();
    }
}
