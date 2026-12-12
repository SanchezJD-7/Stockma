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

public class PlatformTenantsEndpointsTests(StockmaApiFactory factory) : IClassFixture<StockmaApiFactory>
{
    private const string TenantHeader = "X-Tenant-ID";
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private async Task<Guid> SeedTenantAsync(
        string name,
        TenantStatus status,
        DateTimeOffset createdAt,
        string? plan = null,
        string? businessType = null,
        string? city = null,
        string? contactPhone = null)
    {
        var tenantId = Guid.NewGuid();

        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);

        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenants (id, name, status, created_at, updated_at, plan, business_type, city, contact_phone) VALUES ({tenantId}, {name}, {(int)status}, {createdAt}, {createdAt}, {plan}, {businessType}, {city}, {contactPhone}) ON CONFLICT DO NOTHING");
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

    private async Task SeedTenantAdminAsync(Guid tenantId, string email)
    {
        var userId = Guid.NewGuid();

        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0)");

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {TenantRoles.TenantAdmin.ToUpperInvariant()}");
    }

    private async Task SeedMemberAsync(Guid tenantId, string email)
    {
        var userId = Guid.NewGuid();

        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0)");

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {TenantRoles.Member.ToUpperInvariant()}");
    }

    [Fact]
    public async Task GetTenants_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync("Tenant Auth", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync("/api/platform/tenants");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetTenants_con_rol_tenant_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync("Tenant No Owner", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync("/api/platform/tenants");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetTenants_owner_retorna_contrato_paginado_con_detalles_y_charts()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Tenant", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-2), "Enterprise", "Retail", "CABA", "+5411");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-tenants@stockma.local");
        await SeedTenantAdminAsync(ownerTenantId, "admin-owner@stockma.local");
        await SeedMemberAsync(ownerTenantId, "member-owner@stockma.local");

        var recentTrial = await SeedTenantAsync("Farmacia Norte", TenantStatus.Trial, DateTimeOffset.UtcNow.AddDays(-5), "Basic", "Farmacia", "Cordoba", "+54351");
        await SeedTenantAdminAsync(recentTrial, "admin-farmacia@stockma.local");

        var recentSuspended = await SeedTenantAsync("Drogueria Centro", TenantStatus.Suspended, DateTimeOffset.UtcNow.AddDays(-1), "Pro", "Retail", "Rosario", "+54341");

        for (var i = 0; i < 8; i++)
        {
            await SeedTenantAsync($"Bulk Tenant {i:00}", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10 - i), "Basic", "Mayorista");
        }

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/tenants?page=1&pageSize=10");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        var totalItems = payload.GetProperty("pagination").GetProperty("totalItems").GetInt32();
        var totalPages = payload.GetProperty("pagination").GetProperty("totalPages").GetInt32();
        payload.GetProperty("pagination").GetProperty("page").GetInt32().Should().Be(1);
        payload.GetProperty("pagination").GetProperty("pageSize").GetInt32().Should().Be(10);
        totalItems.Should().BeGreaterThanOrEqualTo(12);
        totalPages.Should().Be((int)Math.Ceiling(totalItems / 10d));

        var items = payload.GetProperty("items");
        items.GetArrayLength().Should().Be(10);

        var ownerItem = items.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == ownerTenantId);
        ownerItem.GetProperty("name").GetString().Should().Be("Owner Tenant");
        ownerItem.GetProperty("status").GetString().Should().Be("Active");
        ownerItem.GetProperty("plan").GetString().Should().Be("Enterprise");
        ownerItem.GetProperty("businessType").GetString().Should().Be("Retail");

        var details = ownerItem.GetProperty("details");
        details.GetProperty("city").GetString().Should().Be("CABA");
        details.GetProperty("contactPhone").GetString().Should().Be("+5411");
        details.GetProperty("adminEmail").GetString().Should().Be("admin-owner@stockma.local");
        details.GetProperty("usersCount").GetInt32().Should().Be(3);
        details.GetProperty("generatedRevenue").GetDecimal().Should().Be(0m);
        details.TryGetProperty("createdAt", out var createdAt).Should().BeTrue();
        createdAt.ValueKind.Should().Be(JsonValueKind.String);
        details.TryGetProperty("updatedAt", out var updatedAt).Should().BeTrue();
        updatedAt.ValueKind.Should().Be(JsonValueKind.String);
        details.TryGetProperty("lastActivityAt", out _).Should().BeTrue();

        var charts = payload.GetProperty("charts");
        charts.GetProperty("byStatus").EnumerateArray().Select(x => x.GetProperty("label").GetString()).Should().Contain("Active");
        charts.GetProperty("byPlan").EnumerateArray().Select(x => x.GetProperty("label").GetString()).Should().Contain("Basic");
        charts.GetProperty("byBusinessType").EnumerateArray().Select(x => x.GetProperty("label").GetString()).Should().Contain("Retail");
    }

    [Fact]
    public async Task GetTenants_filtra_por_status_y_search_y_charts_respetan_mismo_filtro()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Base", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-1), "Enterprise", "Retail");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-filter@stockma.local");

        var match = await SeedTenantAsync("Farmacia Uno", TenantStatus.Trial, DateTimeOffset.UtcNow.AddDays(-2), "Basic", "Farmacia");
        await SeedTenantAdminAsync(match, "admin-farmacia-uno@stockma.local");
        await SeedTenantAsync("Farmacia Dos", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-3), "Pro", "Farmacia");
        await SeedTenantAsync("Kiosco Tres", TenantStatus.Trial, DateTimeOffset.UtcNow.AddDays(-4), "Basic", "Kiosco");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/tenants?status=Trial&search=Farm");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        var items = payload.GetProperty("items");
        items.GetArrayLength().Should().Be(1);
        items[0].GetProperty("id").GetGuid().Should().Be(match);
        items[0].GetProperty("name").GetString().Should().Be("Farmacia Uno");

        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(1);

        var statusChart = payload.GetProperty("charts").GetProperty("byStatus").EnumerateArray().ToList();
        statusChart.Should().ContainSingle();
        statusChart[0].GetProperty("label").GetString().Should().Be("Trial");
        statusChart[0].GetProperty("count").GetInt32().Should().Be(1);
    }

    [Fact]
    public async Task GetTenants_search_menor_a_3_chars_no_filtra_por_texto()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Search", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-1), "Enterprise", "Retail");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-search@stockma.local");
        await SeedTenantAsync("Alpha Tenant", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-2), "Basic", "Retail");
        await SeedTenantAsync("Beta Tenant", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-3), "Basic", "Retail");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var withoutSearch = await client.GetAsync("/api/platform/tenants?pageSize=10");
        var withShortSearch = await client.GetAsync("/api/platform/tenants?search=ab&pageSize=10");

        withoutSearch.StatusCode.Should().Be(HttpStatusCode.OK);
        withShortSearch.StatusCode.Should().Be(HttpStatusCode.OK);

        var withoutPayload = await withoutSearch.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var withPayload = await withShortSearch.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        withPayload.GetProperty("pagination").GetProperty("totalItems").GetInt32()
            .Should().Be(withoutPayload.GetProperty("pagination").GetProperty("totalItems").GetInt32());
        withPayload.GetProperty("items").GetArrayLength()
            .Should().Be(withoutPayload.GetProperty("items").GetArrayLength());
    }

    [Fact]
    public async Task GetTenants_filtra_por_multiples_status_y_planes()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Multi", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-1), "Enterprise", "Retail");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-multi@stockma.local");

        var matchTrial = await SeedTenantAsync("Libreria Trial Multi", TenantStatus.Trial, DateTimeOffset.UtcNow.AddDays(-2), "Basic", "Libreria");
        var matchActive = await SeedTenantAsync("Bazar Active Multi", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-3), "Basic", "Bazar");
        var excludedByStatus = await SeedTenantAsync("Bazar Susp Multi", TenantStatus.Suspended, DateTimeOffset.UtcNow.AddDays(-4), "Basic", "Bazar");
        var excludedByPlan = await SeedTenantAsync("Libreria Pro Multi", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-5), "Pro", "Libreria");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/tenants?status=Trial&status=Active&plan=Basic&pageSize=10");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var ids = payload.GetProperty("items").EnumerateArray().Select(x => x.GetProperty("id").GetGuid()).ToList();

        ids.Should().Contain(matchTrial);
        ids.Should().Contain(matchActive);
        ids.Should().NotContain(excludedByStatus);
        ids.Should().NotContain(excludedByPlan);
    }
}





