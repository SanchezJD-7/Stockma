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

public class PlatformActivityEndpointsTests(StockmaApiFactory factory) : IClassFixture<StockmaApiFactory>
{
    private const string TenantHeader = "X-Tenant-ID";
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private async Task<Guid> SeedTenantAsync(string name, TenantStatus status = TenantStatus.Active)
    {
        var tenantId = Guid.NewGuid();
        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();
        var now = DateTimeOffset.UtcNow;
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenants (id, name, status, created_at, updated_at, plan, business_type) VALUES ({tenantId}, {name}, {(int)status}, {now}, {now}, {"Basic"}, {"Retail"}) ON CONFLICT DO NOTHING");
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
            $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0)");
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {PlatformRoles.PlatformOwner.ToUpperInvariant()}");
        return userId;
    }

    private async Task SeedActivityAsync(Guid tenantId, string tenantName, string action, string detail, string actorName, string icon, DateTimeOffset occurredAt)
    {
        var id = Guid.NewGuid();
        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO platform_activity_events (id, tenant_id, tenant_name, action, detail, actor_name, icon, occurred_at) VALUES ({id}, {tenantId}, {tenantName}, {action}, {detail}, {actorName}, {icon}, {occurredAt})");
    }

    [Fact]
    public async Task GetActivity_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync("Tenant Activity Auth");
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync("/api/platform/activity");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetActivity_con_rol_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync("Tenant Activity No Owner");
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync("/api/platform/activity");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetActivity_owner_retorna_contrato_paginado_ordenado_desc()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Activity");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-activity@stockma.local");
        var alphaTenantId = await SeedTenantAsync("Farmacia Alpha");
        var betaTenantId = await SeedTenantAsync("Tienda Beta");

        await SeedActivityAsync(alphaTenantId, "Farmacia Alpha", "Cambio de plan", "Pasó de Básico a Pro.", "Admin Stockma", "workspace_premium", new DateTimeOffset(2026, 11, 10, 10, 0, 0, TimeSpan.Zero));
        await SeedActivityAsync(betaTenantId, "Tienda Beta", "Nuevo tenant", "Tenant creado.", "Sistema", "storefront", new DateTimeOffset(2026, 11, 12, 10, 0, 0, TimeSpan.Zero));

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/activity?page=1&pageSize=12");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        payload.GetProperty("pagination").GetProperty("page").GetInt32().Should().Be(1);
        payload.GetProperty("pagination").GetProperty("pageSize").GetInt32().Should().Be(12);
        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(2);
        payload.GetProperty("pagination").GetProperty("totalPages").GetInt32().Should().Be(1);

        var items = payload.GetProperty("items");
        items.GetArrayLength().Should().Be(2);

        // orden desc por occurredAt
        items[0].GetProperty("tenantName").GetString().Should().Be("Tienda Beta");
        items[1].GetProperty("tenantName").GetString().Should().Be("Farmacia Alpha");

        var first = items[0];
        first.GetProperty("id").GetGuid().Should().NotBe(Guid.Empty);
        first.GetProperty("tenantId").GetGuid().Should().Be(betaTenantId);
        first.GetProperty("action").GetString().Should().Be("Nuevo tenant");
        first.GetProperty("detail").GetString().Should().Be("Tenant creado.");
        first.GetProperty("actor").GetString().Should().Be("Sistema");
        first.GetProperty("icon").GetString().Should().Be("storefront");
        first.TryGetProperty("occurredAt", out var occurredAt).Should().BeTrue();
        occurredAt.ValueKind.Should().Be(JsonValueKind.String);
    }

    [Fact]
    public async Task GetActivity_search_filtra_por_accion_o_tenant_y_recalcula_paginacion()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Activity Search");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-activity-search@stockma.local");
        var gammaTenantId = await SeedTenantAsync("Farmacia Gamma");
        var deltaTenantId = await SeedTenantAsync("Tienda Delta");

        await SeedActivityAsync(gammaTenantId, "Farmacia Gamma", "Cambio de plan gamma", "Detalle 1", "Admin", "workspace_premium", new DateTimeOffset(2027, 1, 10, 10, 0, 0, TimeSpan.Zero));
        await SeedActivityAsync(deltaTenantId, "Tienda Delta", "Nuevo tenant delta", "Detalle 2", "Sistema", "storefront", new DateTimeOffset(2027, 1, 11, 10, 0, 0, TimeSpan.Zero));
        await SeedActivityAsync(gammaTenantId, "Farmacia Gamma", "Usuario suspendido gamma", "Detalle 3", "Sistema", "person_off", new DateTimeOffset(2027, 1, 12, 10, 0, 0, TimeSpan.Zero));

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var byAction = await client.GetAsync("/api/platform/activity?search=plan%20gamma&page=1&pageSize=10");
        byAction.StatusCode.Should().Be(HttpStatusCode.OK);
        var byActionPayload = await byAction.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        byActionPayload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(1);
        byActionPayload.GetProperty("items")[0].GetProperty("action").GetString().Should().Be("Cambio de plan gamma");

        var byTenant = await client.GetAsync("/api/platform/activity?search=delta&page=1&pageSize=10");
        byTenant.StatusCode.Should().Be(HttpStatusCode.OK);
        var byTenantPayload = await byTenant.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        byTenantPayload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(1);
        byTenantPayload.GetProperty("items")[0].GetProperty("tenantName").GetString().Should().Be("Tienda Delta");
    }

    [Fact]
    public async Task GetActivity_filtra_por_rango_fechas_inclusive_y_rango_incompleto_no_filtra()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Activity Dates");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-activity-dates@stockma.local");
        var tenantId = await SeedTenantAsync("Tenant Dates Unique");

        await SeedActivityAsync(tenantId, "Tenant Dates Unique", "Fecha A1", "d1", "Sistema", "info", new DateTimeOffset(2027, 6, 1, 10, 0, 0, TimeSpan.Zero));
        await SeedActivityAsync(tenantId, "Tenant Dates Unique", "Fecha A2", "d2", "Sistema", "info", new DateTimeOffset(2027, 6, 15, 10, 0, 0, TimeSpan.Zero));
        await SeedActivityAsync(tenantId, "Tenant Dates Unique", "Fecha A3", "d3", "Sistema", "info", new DateTimeOffset(2027, 6, 30, 10, 0, 0, TimeSpan.Zero));

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var ranged = await client.GetAsync("/api/platform/activity?dateFrom=2027-06-10T00:00:00Z&dateTo=2027-06-20T23:59:59Z&page=1&pageSize=10");
        ranged.StatusCode.Should().Be(HttpStatusCode.OK);
        var rangedPayload = await ranged.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        rangedPayload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(1);
        rangedPayload.GetProperty("items")[0].GetProperty("action").GetString().Should().Be("Fecha A2");

        // rango incompleto => no filtra por fecha (usa search para acotar al set de esta prueba)
        var incomplete = await client.GetAsync("/api/platform/activity?search=Fecha&dateFrom=2027-06-10T00:00:00Z&page=1&pageSize=10");
        incomplete.StatusCode.Should().Be(HttpStatusCode.OK);
        var incompletePayload = await incomplete.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        incompletePayload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(3);
    }

    [Fact]
    public async Task GetActivity_sin_resultados_retorna_200_vacio_con_paginacion_coherente()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Activity Empty");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-activity-empty@stockma.local");
        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/activity?search=no-existe&page=1&pageSize=12");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        payload.GetProperty("items").GetArrayLength().Should().Be(0);
        payload.GetProperty("pagination").GetProperty("page").GetInt32().Should().Be(1);
        payload.GetProperty("pagination").GetProperty("pageSize").GetInt32().Should().Be(12);
        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(0);
        payload.GetProperty("pagination").GetProperty("totalPages").GetInt32().Should().Be(0);
    }
}
