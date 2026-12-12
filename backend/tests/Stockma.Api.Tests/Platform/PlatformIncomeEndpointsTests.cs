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

public class PlatformIncomeEndpointsTests(StockmaApiFactory factory) : IClassFixture<StockmaApiFactory>
{
    private const string TenantHeader = "X-Tenant-ID";
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private async Task<Guid> SeedTenantAsync(string name, TenantStatus status, DateTimeOffset createdAt, string? plan = null, string? businessType = null)
    {
        var tenantId = Guid.NewGuid();

        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO tenants (id, name, status, created_at, updated_at, plan, business_type) VALUES ({tenantId}, {name}, {(int)status}, {createdAt}, {createdAt}, {plan}, {businessType}) ON CONFLICT DO NOTHING");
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

    private async Task SeedPaymentAsync(
        Guid tenantId,
        DateTimeOffset date,
        string concept,
        int method,
        string? brand,
        string? maskedAccount,
        string reference,
        long amountCop,
        int status)
    {
        var id = Guid.NewGuid();
        var createdAt = date;

        using var scope = factory.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Set(tenantId);
        var context = scope.ServiceProvider.GetRequiredService<StockmaDbContext>();

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO platform_payments (id, tenant_id, date, concept, method, brand, masked_account, reference, amount_cop, status, created_at) VALUES ({id}, {tenantId}, {date}, {concept}, {method}, {brand}, {maskedAccount}, {reference}, {amountCop}, {status}, {createdAt})");
    }

    [Fact]
    public async Task GetIncome_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync("Tenant Income Auth", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync("/api/platform/income");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetIncome_con_rol_tenant_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync("Tenant Income No Owner", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync("/api/platform/income");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetIncome_owner_retorna_contrato_con_summary_items_charts_y_pagination()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Income", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10), "Enterprise", "Retail");
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-income@stockma.local");

        var alphaTenantId = await SeedTenantAsync("Farmacia Alpha", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-20), "Basic", "Farmacia");
        var betaTenantId = await SeedTenantAsync("Tienda Beta", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-20), "Pro", "Retail");

        // method: 0=Card,1=Transfer (expected enum order) | status: 0=Completed,1=Pending,2=Failed,3=Refunded
        await SeedPaymentAsync(alphaTenantId, new DateTimeOffset(2026, 11, 10, 10, 0, 0, TimeSpan.Zero), "Suscripcion mensual", 0, "Visa", "**** 4242", "REF-ALPHA-001", 120000, 0);
        await SeedPaymentAsync(betaTenantId, new DateTimeOffset(2026, 11, 12, 10, 0, 0, TimeSpan.Zero), "Suscripcion mensual", 1, "Bancolombia", "**** 0099", "REF-BETA-001", 80000, 1);
        await SeedPaymentAsync(alphaTenantId, new DateTimeOffset(2026, 11, 15, 10, 0, 0, TimeSpan.Zero), "Upgrade plan", 0, "Mastercard", "**** 1111", "REF-ALPHA-002", 50000, 2);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income?from=2026-11-09T00:00:00Z&to=2026-11-16T23:59:59Z&page=1&pageSize=10");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        payload.GetProperty("summary").GetProperty("totalReceivedCop").GetInt64().Should().Be(120000);
        payload.GetProperty("summary").GetProperty("completedCount").GetInt32().Should().Be(1);
        payload.GetProperty("summary").GetProperty("pendingAmountCop").GetInt64().Should().Be(80000);
        payload.GetProperty("summary").GetProperty("pendingCount").GetInt32().Should().Be(1);
        payload.GetProperty("summary").GetProperty("movementCount").GetInt32().Should().Be(3);

        var items = payload.GetProperty("items");
        items.GetArrayLength().Should().Be(3);

        var completed = items.EnumerateArray().Single(x => x.GetProperty("reference").GetString() == "REF-ALPHA-001");
        completed.GetProperty("tenantName").GetString().Should().Be("Farmacia Alpha");
        completed.GetProperty("concept").GetString().Should().Be("Suscripcion mensual");
        completed.GetProperty("method").GetString().Should().Be("Card");
        completed.GetProperty("brand").GetString().Should().Be("Visa");
        completed.GetProperty("maskedAccount").GetString().Should().Be("**** 4242");
        completed.GetProperty("amountCop").GetInt64().Should().Be(120000);
        completed.GetProperty("status").GetString().Should().Be("Completed");
        completed.GetProperty("tenantId").GetGuid().Should().Be(alphaTenantId);
        completed.TryGetProperty("date", out var date).Should().BeTrue();
        date.ValueKind.Should().Be(JsonValueKind.String);
        // must not expose a full/raw account field
        completed.TryGetProperty("accountNumber", out _).Should().BeFalse();
        completed.TryGetProperty("fullAccount", out _).Should().BeFalse();

        var charts = payload.GetProperty("charts");
        charts.GetProperty("evolution").EnumerateArray().Should().ContainSingle();
        charts.GetProperty("evolution")[0].GetProperty("amountCop").GetInt64().Should().Be(120000);

        var byMethod = charts.GetProperty("byMethod").EnumerateArray().ToList();
        byMethod.Should().Contain(x => x.GetProperty("label").GetString() == "Card");
        byMethod.Should().OnlyContain(x => x.GetProperty("amountCop").GetInt64() > 0);

        var byStatus = charts.GetProperty("byStatus").EnumerateArray().ToList();
        byStatus.Should().Contain(x => x.GetProperty("label").GetString() == "Completed" && x.GetProperty("count").GetInt32() == 1);
        byStatus.Should().Contain(x => x.GetProperty("label").GetString() == "Pending" && x.GetProperty("count").GetInt32() == 1);
        byStatus.Should().Contain(x => x.GetProperty("label").GetString() == "Failed" && x.GetProperty("count").GetInt32() == 1);

        var pagination = payload.GetProperty("pagination");
        pagination.GetProperty("page").GetInt32().Should().Be(1);
        pagination.GetProperty("pageSize").GetInt32().Should().Be(10);
        pagination.GetProperty("totalItems").GetInt32().Should().Be(3);
        pagination.GetProperty("totalPages").GetInt32().Should().Be(1);
    }

    [Fact]
    public async Task GetIncome_paginacion_recalcula_sobre_resultado_filtrado()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Income Paging", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-income-paging@stockma.local");
        var tenantId = await SeedTenantAsync("Tenant Paging", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        for (var i = 0; i < 12; i++)
        {
            await SeedPaymentAsync(tenantId, new DateTimeOffset(2026, 10, 1, 10, 0, 0, TimeSpan.Zero).AddDays(i), "Pago", 0, "Visa", "**** 4242", $"REF-PAGE-{i:00}", 1000 + i, 0);
        }

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var page1 = await client.GetAsync("/api/platform/income?from=2026-10-01T00:00:00Z&to=2026-10-31T23:59:59Z&page=1&pageSize=10");
        var page2 = await client.GetAsync("/api/platform/income?from=2026-10-01T00:00:00Z&to=2026-10-31T23:59:59Z&page=2&pageSize=10");

        page1.StatusCode.Should().Be(HttpStatusCode.OK);
        page2.StatusCode.Should().Be(HttpStatusCode.OK);

        var payload1 = await page1.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var payload2 = await page2.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        payload1.GetProperty("items").GetArrayLength().Should().Be(10);
        payload1.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(12);
        payload1.GetProperty("pagination").GetProperty("totalPages").GetInt32().Should().Be(2);

        payload2.GetProperty("items").GetArrayLength().Should().Be(2);
        payload2.GetProperty("pagination").GetProperty("page").GetInt32().Should().Be(2);
        payload2.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(12);
    }

    [Fact]
    public async Task GetIncome_filtros_search_status_method_y_rango_aplican_a_summary_items_y_charts()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Income Filter", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-income-filter@stockma.local");

        var alpha = await SeedTenantAsync("Farmacia Filtro", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var beta = await SeedTenantAsync("Kiosco Otro", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        await SeedPaymentAsync(alpha, new DateTimeOffset(2026, 09, 01, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 1111", "REF-FARM-001", 100000, 0); // completed card alpha
        await SeedPaymentAsync(alpha, new DateTimeOffset(2026, 09, 02, 10, 0, 0, TimeSpan.Zero), "Plan", 1, "Bancolombia", "**** 2222", "REF-FARM-002", 70000, 1); // pending transfer alpha
        await SeedPaymentAsync(beta, new DateTimeOffset(2026, 09, 01, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 3333", "REF-KIOS-001", 50000, 0); // completed card beta
        await SeedPaymentAsync(alpha, new DateTimeOffset(2026, 08, 01, 10, 0, 0, TimeSpan.Zero), "Viejo", 0, "Visa", "**** 4444", "REF-FARM-OLD", 99999, 0); // outside range

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income?search=Farm&status=Completed&method=Card&from=2026-09-01T00:00:00Z&to=2026-09-30T23:59:59Z&page=1&pageSize=10");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        var items = payload.GetProperty("items");
        items.GetArrayLength().Should().Be(1);
        items[0].GetProperty("reference").GetString().Should().Be("REF-FARM-001");

        payload.GetProperty("summary").GetProperty("totalReceivedCop").GetInt64().Should().Be(100000);
        payload.GetProperty("summary").GetProperty("completedCount").GetInt32().Should().Be(1);
        payload.GetProperty("summary").GetProperty("pendingAmountCop").GetInt64().Should().Be(0);
        payload.GetProperty("summary").GetProperty("pendingCount").GetInt32().Should().Be(0);
        payload.GetProperty("summary").GetProperty("movementCount").GetInt32().Should().Be(1);

        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(1);

        var statusChart = payload.GetProperty("charts").GetProperty("byStatus").EnumerateArray().ToList();
        statusChart.Should().ContainSingle();
        statusChart[0].GetProperty("label").GetString().Should().Be("Completed");
        statusChart[0].GetProperty("count").GetInt32().Should().Be(1);

        var methodChart = payload.GetProperty("charts").GetProperty("byMethod").EnumerateArray().ToList();
        methodChart.Should().ContainSingle();
        methodChart[0].GetProperty("label").GetString().Should().Be("Card");
    }

    [Fact]
    public async Task GetIncome_search_menor_a_3_chars_no_filtra_por_texto()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Income Search", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-income-search@stockma.local");
        var alpha = await SeedTenantAsync("Alpha Search Tenant", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var beta = await SeedTenantAsync("Beta Search Tenant", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        await SeedPaymentAsync(alpha, new DateTimeOffset(2026, 11, 01, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 1111", "REF-SEARCH-001", 10000, 0);
        await SeedPaymentAsync(beta, new DateTimeOffset(2026, 11, 02, 10, 0, 0, TimeSpan.Zero), "Plan", 1, "Nequi", "**** 2222", "REF-SEARCH-002", 20000, 0);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var withoutSearch = await client.GetAsync("/api/platform/income?pageSize=10");
        var withShortSearch = await client.GetAsync("/api/platform/income?search=Al&pageSize=10");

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
    public async Task GetIncome_search_por_referencia_con_3_o_mas_chars_filtra()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Income Ref", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-income-ref@stockma.local");
        var tenantId = await SeedTenantAsync("Tenant Ref", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        await SeedPaymentAsync(tenantId, new DateTimeOffset(2026, 11, 01, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 1111", "ABC-UNIQUE-99", 10000, 0);
        await SeedPaymentAsync(tenantId, new DateTimeOffset(2026, 11, 02, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 1111", "XYZ-OTHER-11", 20000, 0);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income?search=ABC&pageSize=10");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(1);
        payload.GetProperty("items")[0].GetProperty("reference").GetString().Should().Be("ABC-UNIQUE-99");
    }

    [Fact]
    public async Task GetIncome_periodo_last_week_filtra_y_all_incluye_historial()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Income Period", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-income-period@stockma.local");
        var tenantId = await SeedTenantAsync("Tenant Income Period", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        await SeedPaymentAsync(tenantId, DateTimeOffset.UtcNow.AddDays(-2), "Reciente", 0, "Visa", "**** 1000", "REF-PERIOD-NEW", 50000, 0);
        await SeedPaymentAsync(tenantId, DateTimeOffset.UtcNow.AddDays(-120), "Antiguo", 0, "Visa", "**** 2000", "REF-PERIOD-OLD", 70000, 0);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var lastWeek = await client.GetAsync("/api/platform/income?search=REF-PERIOD&period=last_week&pageSize=10");
        var all = await client.GetAsync("/api/platform/income?search=REF-PERIOD&period=all&pageSize=10");

        lastWeek.StatusCode.Should().Be(HttpStatusCode.OK);
        all.StatusCode.Should().Be(HttpStatusCode.OK);

        var lastWeekPayload = await lastWeek.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        var allPayload = await all.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        lastWeekPayload.GetProperty("items").EnumerateArray().Select(x => x.GetProperty("reference").GetString())
            .Should().Contain("REF-PERIOD-NEW")
            .And.NotContain("REF-PERIOD-OLD");
        lastWeekPayload.GetProperty("summary").GetProperty("movementCount").GetInt32().Should().Be(1);

        allPayload.GetProperty("items").EnumerateArray().Select(x => x.GetProperty("reference").GetString())
            .Should().Contain(["REF-PERIOD-NEW", "REF-PERIOD-OLD"]);
        allPayload.GetProperty("summary").GetProperty("movementCount").GetInt32().Should().Be(2);
    }

    [Fact]
    public async Task GetIncome_sin_resultados_retorna_200_con_estructuras_vacias_y_ceros_coherentes()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Income Empty", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-income-empty@stockma.local");
        var tenantId = await SeedTenantAsync("Tenant Income Empty", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        await SeedPaymentAsync(tenantId, new DateTimeOffset(2026, 11, 01, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 1111", "REF-EMPTY-001", 10000, 0);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income?search=ZZZNOMATCH&pageSize=10");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);

        payload.GetProperty("items").GetArrayLength().Should().Be(0);

        payload.GetProperty("summary").GetProperty("totalReceivedCop").GetInt64().Should().Be(0);
        payload.GetProperty("summary").GetProperty("completedCount").GetInt32().Should().Be(0);
        payload.GetProperty("summary").GetProperty("pendingAmountCop").GetInt64().Should().Be(0);
        payload.GetProperty("summary").GetProperty("pendingCount").GetInt32().Should().Be(0);
        payload.GetProperty("summary").GetProperty("movementCount").GetInt32().Should().Be(0);

        payload.GetProperty("charts").GetProperty("evolution").GetArrayLength().Should().Be(0);
        payload.GetProperty("charts").GetProperty("byMethod").GetArrayLength().Should().Be(0);
        payload.GetProperty("charts").GetProperty("byStatus").GetArrayLength().Should().Be(0);

        payload.GetProperty("pagination").GetProperty("page").GetInt32().Should().Be(1);
        payload.GetProperty("pagination").GetProperty("totalItems").GetInt32().Should().Be(0);
        payload.GetProperty("pagination").GetProperty("totalPages").GetInt32().Should().Be(0);
    }
}
