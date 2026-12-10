using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Stockma.Application.Common;
using Stockma.Application.Identity;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Api.Tests;

public class PlatformProfileEndpointsTests(StockmaApiFactory factory) : IClassFixture<StockmaApiFactory>
{
    private const string TenantHeader = "X-Tenant-ID";
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private async Task<Guid> SeedTenantAsync()
    {
        var tenantId = Guid.NewGuid();

        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);

        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenants (id, name, status, created_at) VALUES ({tenantId}, {"Tenant Test"}, 1, {DateTimeOffset.UtcNow}) ON CONFLICT DO NOTHING");
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenant_settings (tenant_id, max_trusted_devices, green_months, yellow_months, next_sku_number) VALUES ({tenantId}, 2, 6, 3, 1) ON CONFLICT DO NOTHING");

        return tenantId;
    }

    [Fact]
    public async Task GetProfile_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync();
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync("/api/platform/profile");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetProfile_con_rol_tenant_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync();
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync("/api/platform/profile");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetProfile_con_platform_owner_retorna_perfil_actual()
    {
        var tenantId = await SeedTenantAsync();

        var userId = Guid.NewGuid();
        const string email = "owner@stockma.local";

        using (var scope = factory.Services.CreateScope())
        {
            scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
            var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

            await context.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO users (id, tenant_id, email, normalized_email, user_name, normalized_user_name, email_confirmed, password_hash, security_stamp, concurrency_stamp, phone_number_confirmed, two_factor_enabled, lockout_enabled, access_failed_count) VALUES ({userId}, {tenantId}, {email}, {email.ToUpperInvariant()}, {email}, {email.ToUpperInvariant()}, true, 'hash', {Guid.NewGuid().ToString()}, {Guid.NewGuid().ToString()}, false, false, true, 0)");

            await context.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO user_roles (user_id, role_id) SELECT {userId}, id FROM roles WHERE normalized_name = {PlatformRoles.PlatformOwner.ToUpperInvariant()}");
        }

        var client = factory.CreateAuthenticatedClient(tenantId, tenantId, PlatformRoles.PlatformOwner, userId);

        var response = await client.GetAsync("/api/platform/profile");

        response.StatusCode.Should().Be(HttpStatusCode.OK);

        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        payload.GetProperty("userId").GetGuid().Should().Be(userId);
        payload.GetProperty("role").GetString().Should().Be(PlatformRoles.PlatformOwner);
        payload.GetProperty("tenantId").GetGuid().Should().Be(tenantId);
        payload.GetProperty("email").GetString().Should().Be(email);
        payload.TryGetProperty("displayName", out _).Should().BeTrue();
    }
}
