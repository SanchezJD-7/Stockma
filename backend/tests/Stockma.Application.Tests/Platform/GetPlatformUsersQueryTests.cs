using FluentAssertions;
using Stockma.Application.Platform.Users;
using Stockma.Application.Platform;
using Stockma.Domain.Enums;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Tests;

public class GetPlatformUsersQueryTests
{
    private static readonly Guid TenantId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    [Fact]
    public async Task Handle_normaliza_search_menor_a_3_chars_como_null_y_aplica_defaults()
    {
        var reader = new FakePlatformUserReader();
        var handler = new GetPlatformUsersQueryHandler(reader);

        var result = await handler.Handle(new GetPlatformUsersQuery(TenantId, Search: "ab", Page: 0, PageSize: 999), CancellationToken.None);

        reader.LastFilter.Should().NotBeNull();
        reader.LastFilter!.TenantId.Should().Be(TenantId);
        reader.LastFilter.Search.Should().BeNull();
        reader.LastFilter.Page.Should().Be(1);
        reader.LastFilter.PageSize.Should().Be(12);
        result.Should().BeSameAs(reader.Result);
    }

    [Fact]
    public async Task Handle_pasa_filtros_validos_al_reader()
    {
        var reader = new FakePlatformUserReader();
        var handler = new GetPlatformUsersQueryHandler(reader);

        await handler.Handle(new GetPlatformUsersQuery(TenantId, Search: "  Ana  ", Page: 2, PageSize: 12), CancellationToken.None);

        reader.LastFilter.Should().NotBeNull();
        reader.LastFilter!.TenantId.Should().Be(TenantId);
        reader.LastFilter.Search.Should().Be("Ana");
        reader.LastFilter.Page.Should().Be(2);
        reader.LastFilter.PageSize.Should().Be(12);
    }

    [Fact]
    public async Task Handle_rechaza_tenant_id_vacio()
    {
        var reader = new FakePlatformUserReader();
        var handler = new GetPlatformUsersQueryHandler(reader);

        var act = () => handler.Handle(new GetPlatformUsersQuery(Guid.Empty), CancellationToken.None);

        await act.Should().ThrowAsync<ValidationFailedException>();
        reader.LastFilter.Should().BeNull();
    }

    private sealed class FakePlatformUserReader : IPlatformUserReader
    {
        public PlatformUsersFilter? LastFilter { get; private set; }

        public PlatformUsersResult Result { get; } = new(
            [new PlatformUserListItemDto(
                Guid.NewGuid(),
                TenantId,
                "Ana Torres",
                "ana@stockma.local",
                "Member",
                UserStatus.Active,
                null,
                DateTimeOffset.UtcNow,
                null)],
            new PlatformPaginationDto(1, 12, 1, 1));

        public Task<PlatformUsersResult> GetUsersAsync(PlatformUsersFilter filter, CancellationToken cancellationToken = default)
        {
            LastFilter = filter;
            return Task.FromResult(Result);
        }

        public Task<PlatformUserStatusHistoryResult?> GetUserStatusHistoryAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken = default)
            => Task.FromResult<PlatformUserStatusHistoryResult?>(new PlatformUserStatusHistoryResult(userId, []));
    }
}
