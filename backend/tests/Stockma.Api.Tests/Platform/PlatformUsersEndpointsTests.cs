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

public class PlatformUsersEndpointsTests(StockmaApiFactory factory) : IClassFixture<StockmaApiFactory>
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
            $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count, display_name, status, created_at) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0, {"Owner User"}, {(int)UserStatus.Active}, {DateTimeOffset.UtcNow})");
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {PlatformRoles.PlatformOwner.ToUpperInvariant()}");
        return userId;
    }

    private async Task<Guid> SeedTenantUserAsync(Guid tenantId, string email, string displayName, string role, UserStatus status = UserStatus.Active)
    {
        var userId = Guid.NewGuid();
        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();
        var createdAt = DateTimeOffset.UtcNow.AddDays(-5);
        DateTimeOffset? suspendedAt = status == UserStatus.Suspended ? DateTimeOffset.UtcNow.AddDays(-1) : null;
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count, display_name, status, created_at, suspended_at) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0, {displayName}, {(int)status}, {createdAt}, {suspendedAt})");
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {role.ToUpperInvariant()}");
        return userId;
    }

    [Fact]
    public async Task GetUsers_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync("Tenant Auth Users");
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync($"/api/platform/users?tenantId={tenantId}");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetUsers_con_rol_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync("Tenant No Owner Users");
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync($"/api/platform/users?tenantId={tenantId}");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetUsers_owner_retorna_contrato_paginado()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Users Tenant");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-users@stockma.local");
        var targetTenantId = await SeedTenantAsync("Target Users Tenant");
        await SeedTenantUserAsync(targetTenantId, "ana-u1@tenant.local", "Ana Torres", TenantRoles.Member, UserStatus.Active);
        await SeedTenantUserAsync(targetTenantId, "bruno-u1@tenant.local", "Bruno Diaz", TenantRoles.TenantAdmin, UserStatus.Suspended);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync($"/api/platform/users?tenantId={targetTenantId}&page=1&pageSize=12");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        payload.GetProperty("pagination").GetProperty("page").GetInt32().Should().Be(1);
        payload.GetProperty("pagination").GetProperty("pageSize").GetInt32().Should().Be(12);
        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(2);

        var items = payload.GetProperty("items");
        items.GetArrayLength().Should().Be(2);

        var ana = items.EnumerateArray().Single(x => x.GetProperty("email").GetString() == "ana-u1@tenant.local");
        ana.GetProperty("name").GetString().Should().Be("Ana Torres");
        ana.GetProperty("role").GetString().Should().Be(TenantRoles.Member);
        ana.GetProperty("status").GetString().Should().Be("Active");
        ana.GetProperty("tenantId").GetGuid().Should().Be(targetTenantId);
        ana.TryGetProperty("createdAt", out _).Should().BeTrue();
        ana.TryGetProperty("lastAccessAt", out _).Should().BeTrue();
        ana.TryGetProperty("suspendedAt", out _).Should().BeTrue();
    }

    [Fact]
    public async Task GetUsers_sin_tenantId_retorna_400()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Missing TenantId");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-missing-tenant@stockma.local");
        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/users");

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GetUsers_search_menor_a_3_chars_no_filtra()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Search Users");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-search-users@stockma.local");
        var targetTenantId = await SeedTenantAsync("Target Search Users");
        await SeedTenantUserAsync(targetTenantId, "ana-u3@tenant.local", "Ana Torres", TenantRoles.Member);
        await SeedTenantUserAsync(targetTenantId, "bruno-u3@tenant.local", "Bruno Diaz", TenantRoles.Member);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var withoutSearch = await client.GetAsync($"/api/platform/users?tenantId={targetTenantId}&pageSize=12");
        var withShortSearch = await client.GetAsync($"/api/platform/users?tenantId={targetTenantId}&search=an&pageSize=12");

        withoutSearch.StatusCode.Should().Be(HttpStatusCode.OK);
        withShortSearch.StatusCode.Should().Be(HttpStatusCode.OK);

        var withoutPayload = await withoutSearch.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var withPayload = await withShortSearch.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        withPayload.GetProperty("pagination").GetProperty("totalItems").GetInt32()
            .Should().Be(withoutPayload.GetProperty("pagination").GetProperty("totalItems").GetInt32());
    }

    [Fact]
    public async Task GetUsers_busca_por_nombre_o_correo_con_3_chars()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Filter Users");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-filter-users@stockma.local");
        var targetTenantId = await SeedTenantAsync("Target Filter Users");
        await SeedTenantUserAsync(targetTenantId, "ana-u3@tenant.local", "Ana Torres", TenantRoles.Member);
        await SeedTenantUserAsync(targetTenantId, "bruno-u3@tenant.local", "Bruno Diaz", TenantRoles.Member);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync($"/api/platform/users?tenantId={targetTenantId}&search=bru&pageSize=12");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(1);
        payload.GetProperty("items")[0].GetProperty("email").GetString().Should().Be("bruno-u3@tenant.local");
    }

    [Fact]
    public async Task GetUsers_tenant_sin_usuarios_retorna_lista_vacia()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Empty Users");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-empty-users@stockma.local");
        var targetTenantId = await SeedTenantAsync("Target Empty Users");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync($"/api/platform/users?tenantId={targetTenantId}&page=1&pageSize=12");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        payload.GetProperty("items").GetArrayLength().Should().Be(0);
        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(0);
        payload.GetProperty("pagination").GetProperty("totalPages").GetInt32().Should().Be(0);
    }
}
