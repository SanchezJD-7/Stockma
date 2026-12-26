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

public class PlatformUserStatusHistoryEndpointsTests(StockmaApiFactory factory) : IClassFixture<StockmaApiFactory>
{
    private const string TenantHeader = "X-Tenant-ID";
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private async Task<Guid> SeedTenantAsync(string name)
    {
        var tenantId = Guid.NewGuid();
        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();
        var now = DateTimeOffset.UtcNow;
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenants (id, name, status, created_at, updated_at, plan, business_type) VALUES ({tenantId}, {name}, {(int)TenantStatus.Active}, {now}, {now}, {"Basic"}, {"Retail"}) ON CONFLICT DO NOTHING");
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenant_settings (tenant_id, max_trusted_devices, green_months, yellow_months, next_sku_number) VALUES ({tenantId}, 2, 6, 3, 1) ON CONFLICT DO NOTHING");
        return tenantId;
    }

    private async Task<Guid> SeedOwnerUserAsync(Guid tenantId, string email)
    {
        var userId = Guid.NewGuid();
        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count, display_name, status, created_at) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0, {"Owner User"}, {(int)UserStatus.Active}, {DateTimeOffset.UtcNow})");
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {PlatformRoles.PlatformOwner.ToUpperInvariant()}");
        return userId;
    }

    private async Task<Guid> SeedTenantUserAsync(Guid tenantId, string email, string displayName)
    {
        var userId = Guid.NewGuid();
        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count, display_name, status, created_at) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0, {displayName}, {(int)UserStatus.Active}, {DateTimeOffset.UtcNow.AddDays(-10)})");
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {TenantRoles.Member.ToUpperInvariant()}");
        return userId;
    }

    private async Task SeedHistoryAsync(Guid tenantId, Guid userId, UserStatus? from, UserStatus to, DateTimeOffset occurredAt, string reason, string actorName)
    {
        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();
        var id = Guid.NewGuid();
        int? fromInt = from.HasValue ? (int)from.Value : null;
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_status_history (id, user_id, tenant_id, from_status, to_status, occurred_at, reason, actor_name) VALUES ({id}, {userId}, {tenantId}, {fromInt}, {(int)to}, {occurredAt}, {reason}, {actorName})");
    }

    [Fact]
    public async Task GetStatusHistory_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync("Tenant Hist Auth");
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync($"/api/platform/users/{Guid.NewGuid()}/status-history?tenantId={tenantId}");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetStatusHistory_con_rol_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync("Tenant Hist No Owner");
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync($"/api/platform/users/{Guid.NewGuid()}/status-history?tenantId={tenantId}");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetStatusHistory_owner_retorna_items_orden_desc()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Hist Tenant");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-hist@stockma.local");
        var targetTenantId = await SeedTenantAsync("Target Hist Tenant");
        var userId = await SeedTenantUserAsync(targetTenantId, "ana-h1@tenant.local", "Ana Torres");

        await SeedHistoryAsync(targetTenantId, userId, null, UserStatus.Active, DateTimeOffset.UtcNow.AddDays(-3), "Alta inicial", "Sistema");
        await SeedHistoryAsync(targetTenantId, userId, UserStatus.Active, UserStatus.Suspended, DateTimeOffset.UtcNow.AddDays(-1), "Falta de pago", "Owner Admin");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync($"/api/platform/users/{userId}/status-history?tenantId={targetTenantId}");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        payload.GetProperty("userId").GetGuid().Should().Be(userId);
        var items = payload.GetProperty("items");
        items.GetArrayLength().Should().Be(2);
        items[0].GetProperty("toStatus").GetString().Should().Be("Suspended");
        items[0].GetProperty("fromStatus").GetString().Should().Be("Active");
        items[0].GetProperty("reason").GetString().Should().Be("Falta de pago");
        items[0].GetProperty("actorName").GetString().Should().Be("Owner Admin");
        items[1].GetProperty("toStatus").GetString().Should().Be("Active");
    }

    [Fact]
    public async Task GetStatusHistory_usuario_sin_eventos_retorna_lista_vacia()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Hist Empty");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-hist-empty@stockma.local");
        var targetTenantId = await SeedTenantAsync("Target Hist Empty");
        var userId = await SeedTenantUserAsync(targetTenantId, "bruno-h2@tenant.local", "Bruno Diaz");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync($"/api/platform/users/{userId}/status-history?tenantId={targetTenantId}");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        payload.GetProperty("items").GetArrayLength().Should().Be(0);
    }

    [Fact]
    public async Task GetStatusHistory_usuario_inexistente_retorna_404()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Hist 404");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-hist-404@stockma.local");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync($"/api/platform/users/{Guid.NewGuid()}/status-history?tenantId={ownerTenantId}");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}
