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

        await SeedPaymentAsync(alpha, new DateTimeOffset(2026, 09, 01, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 1111", "REF-FARM-001", 100000, 0);
        await SeedPaymentAsync(alpha, new DateTimeOffset(2026, 09, 02, 10, 0, 0, TimeSpan.Zero), "Plan", 1, "Bancolombia", "**** 2222", "REF-FARM-002", 70000, 1);
        await SeedPaymentAsync(alpha, new DateTimeOffset(2026, 08, 01, 10, 0, 0, TimeSpan.Zero), "Viejo", 0, "Visa", "**** 4444", "REF-FARM-OLD", 99999, 0);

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

    [Fact]
    public async Task ExportIncome_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync("Tenant Export Auth", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync("/api/platform/income/export?format=csv");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task ExportIncome_con_rol_tenant_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync("Tenant Export No Owner", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync("/api/platform/income/export?format=csv");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ExportIncome_csv_retorna_archivo_con_content_type_y_nombre_con_fecha()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Export Csv", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-export-csv@stockma.local");
        var tenantId = await SeedTenantAsync("Tenant Export Csv", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        await SeedPaymentAsync(tenantId, new DateTimeOffset(2027, 01, 10, 10, 0, 0, TimeSpan.Zero), "Suscripcion mensual", 0, "Visa", "**** 4242", "REF-CSV-001", 120000, 0);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income/export?format=csv&from=2027-01-01T00:00:00Z&to=2027-01-31T23:59:59Z");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        response.Content.Headers.ContentType?.MediaType.Should().Be("text/csv");

        var contentDisposition = response.Content.Headers.ContentDisposition;
        contentDisposition.Should().NotBeNull();
        contentDisposition!.DispositionType.Should().Be("attachment");
        (contentDisposition.FileNameStar ?? contentDisposition.FileName)
            .Should().MatchRegex(@"^income-\d{8}\.csv$");
    }

    [Fact]
    public async Task ExportIncome_csv_respeta_filtros_y_exporta_conjunto_filtrado_completo_sin_paginacion()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Export Full", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-export-full@stockma.local");
        var alpha = await SeedTenantAsync("Clinica Export", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var beta = await SeedTenantAsync("Kiosco Export", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        for (var i = 0; i < 12; i++)
        {
            await SeedPaymentAsync(alpha, new DateTimeOffset(2027, 02, 10, 10, 0, 0, TimeSpan.Zero).AddDays(i), "Plan mensual", 0, "Visa", "**** 4242", $"REF-EXP-MATCH-{i:00}", 100000 + i, 0);
        }

        await SeedPaymentAsync(beta, new DateTimeOffset(2027, 02, 15, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 9999", "REF-OTHER-001", 50000, 0);
        await SeedPaymentAsync(alpha, new DateTimeOffset(2027, 02, 15, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 4242", "REF-EXP-FAILED-01", 50000, 2);
        await SeedPaymentAsync(alpha, new DateTimeOffset(2027, 02, 15, 10, 0, 0, TimeSpan.Zero), "Plan", 1, "Bancolombia", "**** 0099", "REF-EXP-TRANSFER-01", 50000, 0);
        await SeedPaymentAsync(alpha, new DateTimeOffset(2027, 01, 01, 10, 0, 0, TimeSpan.Zero), "Viejo", 0, "Visa", "**** 4242", "REF-EXP-OLD-01", 99999, 0);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income/export?format=csv&search=Clin&status=Completed&method=Card&from=2027-02-01T00:00:00Z&to=2027-02-28T23:59:59Z");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        response.Content.Headers.ContentType?.MediaType.Should().Be("text/csv");

        var csv = await response.Content.ReadAsStringAsync();
        var lines = csv.Replace("\r\n", "\n").Split('\n', StringSplitOptions.RemoveEmptyEntries);

        lines.Should().HaveCount(13);
        lines[0].Should().Contain("Fecha");
        lines[0].Should().Contain("Tenant");
        lines[0].Should().Contain("Concepto");
        lines[0].Should().Contain("Referencia");
        lines[0].Should().Contain("Monto COP");
        lines[0].Should().Contain("Estado");

        csv.Should().Contain("REF-EXP-MATCH-00");
        csv.Should().Contain("REF-EXP-MATCH-11");
        csv.Should().Contain("Clinica Export");
        csv.Should().Contain("Visa **** 4242");

        csv.Should().NotContain("REF-OTHER-001");
        csv.Should().NotContain("REF-EXP-FAILED-01");
        csv.Should().NotContain("REF-EXP-TRANSFER-01");
        csv.Should().NotContain("REF-EXP-OLD-01");
    }

    [Fact]
    public async Task ExportIncome_pdf_sin_auth_retorna_401()
    {
        var tenantId = await SeedTenantAsync("Tenant Export Pdf Auth", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(TenantHeader, tenantId.ToString());

        var response = await client.GetAsync("/api/platform/income/export?format=pdf");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task ExportIncome_pdf_con_rol_tenant_no_owner_retorna_403()
    {
        var tenantId = await SeedTenantAsync("Tenant Export Pdf No Owner", TenantStatus.Active, DateTimeOffset.UtcNow);
        var client = factory.CreateAuthenticatedClient(tenantId, TenantRoles.TenantAdmin);

        var response = await client.GetAsync("/api/platform/income/export?format=pdf");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ExportIncome_pdf_retorna_archivo_con_content_type_nombre_y_bytes_no_vacios()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Export Pdf", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-export-pdf@stockma.local");
        var tenantId = await SeedTenantAsync("Tenant Export Pdf", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        await SeedPaymentAsync(tenantId, new DateTimeOffset(2027, 03, 10, 10, 0, 0, TimeSpan.Zero), "Suscripcion mensual", 0, "Visa", "**** 4242", "REF-PDF-001", 120000, 0);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income/export?format=pdf&from=2027-03-01T00:00:00Z&to=2027-03-31T23:59:59Z");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        response.Content.Headers.ContentType?.MediaType.Should().Be("application/pdf");

        var contentDisposition = response.Content.Headers.ContentDisposition;
        contentDisposition.Should().NotBeNull();
        contentDisposition!.DispositionType.Should().Be("attachment");
        (contentDisposition.FileNameStar ?? contentDisposition.FileName)
            .Should().MatchRegex(@"^income-\d{8}\.pdf$");

        var bytes = await response.Content.ReadAsByteArrayAsync();
        bytes.Should().NotBeEmpty();
        System.Text.Encoding.ASCII.GetString(bytes.Take(4).ToArray()).Should().Be("%PDF");
    }

    [Fact]
    public async Task ExportIncome_pdf_respeta_filtros_y_exporta_conjunto_filtrado_completo_sin_paginacion()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Export Pdf Full", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-export-pdf-full@stockma.local");
        var alpha = await SeedTenantAsync("Clinica Pdf", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var beta = await SeedTenantAsync("Kiosco Pdf", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));

        for (var i = 0; i < 12; i++)
        {
            await SeedPaymentAsync(alpha, new DateTimeOffset(2027, 04, 10, 10, 0, 0, TimeSpan.Zero).AddDays(i), "Plan mensual", 0, "Visa", "**** 4242", $"REF-PDF-MATCH-{i:00}", 100000 + i, 0);
        }

        await SeedPaymentAsync(beta, new DateTimeOffset(2027, 04, 15, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 9999", "REF-PDF-OTHER-001", 50000, 0);
        await SeedPaymentAsync(alpha, new DateTimeOffset(2027, 04, 15, 10, 0, 0, TimeSpan.Zero), "Plan", 0, "Visa", "**** 4242", "REF-PDF-FAILED-01", 50000, 2);
        await SeedPaymentAsync(alpha, new DateTimeOffset(2027, 04, 15, 10, 0, 0, TimeSpan.Zero), "Plan", 1, "Bancolombia", "**** 0099", "REF-PDF-TRANSFER-01", 50000, 0);
        await SeedPaymentAsync(alpha, new DateTimeOffset(2027, 01, 01, 10, 0, 0, TimeSpan.Zero), "Viejo", 0, "Visa", "**** 4242", "REF-PDF-OLD-01", 99999, 0);

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income/export?format=pdf&search=Clin&status=Completed&method=Card&from=2027-04-01T00:00:00Z&to=2027-04-30T23:59:59Z");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        response.Content.Headers.ContentType?.MediaType.Should().Be("application/pdf");

        var bytes = await response.Content.ReadAsByteArrayAsync();
        bytes.Should().NotBeEmpty();
        System.Text.Encoding.ASCII.GetString(bytes.Take(4).ToArray()).Should().Be("%PDF");
        bytes.Length.Should().BeGreaterThan(500);
    }

    [Fact]
    public async Task ExportIncome_formato_invalido_retorna_400()
    {
        var ownerTenantId = await SeedTenantAsync("Owner Export Bad Format", TenantStatus.Active, DateTimeOffset.UtcNow.AddDays(-10));
        var ownerUserId = await SeedOwnerUserAsync(ownerTenantId, "owner-export-bad-format@stockma.local");

        var client = factory.CreateAuthenticatedClient(ownerTenantId, ownerTenantId, PlatformRoles.PlatformOwner, ownerUserId);

        var response = await client.GetAsync("/api/platform/income/export?format=xlsx");

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var body = await response.Content.ReadAsStringAsync();
        body.Should().Contain("xlsx");
        body.Should().Contain("csv");
        body.Should().Contain("pdf");
    }
}
