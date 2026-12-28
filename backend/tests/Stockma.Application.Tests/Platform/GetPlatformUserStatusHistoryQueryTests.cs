using FluentAssertions;
using Stockma.Application.Platform.Users;
using Stockma.Application.Platform;
using Stockma.Domain.Enums;
using Stockma.Domain.Exceptions;

namespace Stockma.Application.Tests;

public class GetPlatformUserStatusHistoryQueryTests
{
    private static readonly Guid TenantId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    [Fact]
    public async Task Handle_rechaza_tenant_id_vacio()
    {
        var reader = new FakePlatformUserReader();
        var handler = new GetPlatformUserStatusHistoryQueryHandler(reader);

        var act = () => handler.Handle(new GetPlatformUserStatusHistoryQuery(Guid.Empty, Guid.NewGuid()), CancellationToken.None);

        await act.Should().ThrowAsync<ValidationFailedException>();
        reader.LastHistoryUserId.Should().BeNull();
    }

    [Fact]
    public async Task Handle_rechaza_user_id_vacio()
    {
        var reader = new FakePlatformUserReader();
        var handler = new GetPlatformUserStatusHistoryQueryHandler(reader);

        var act = () => handler.Handle(new GetPlatformUserStatusHistoryQuery(TenantId, Guid.Empty), CancellationToken.None);

        await act.Should().ThrowAsync<ValidationFailedException>();
        reader.LastHistoryUserId.Should().BeNull();
    }

    [Fact]
    public async Task Handle_pasa_ids_al_reader()
    {
        var reader = new FakePlatformUserReader();
        var handler = new GetPlatformUserStatusHistoryQueryHandler(reader);
        var userId = Guid.NewGuid();

        var result = await handler.Handle(new GetPlatformUserStatusHistoryQuery(TenantId, userId), CancellationToken.None);

        reader.LastTenantId.Should().Be(TenantId);
        reader.LastHistoryUserId.Should().Be(userId);
        result.Should().NotBeNull();
        result!.Items.Should().HaveCount(1);
    }

    [Fact]
    public async Task Handle_devuelve_null_cuando_usuario_no_existe()
    {
        var reader = new FakePlatformUserReader { HistoryResult = null };
        var handler = new GetPlatformUserStatusHistoryQueryHandler(reader);

        var result = await handler.Handle(new GetPlatformUserStatusHistoryQuery(TenantId, Guid.NewGuid()), CancellationToken.None);

        result.Should().BeNull();
    }

    private sealed class FakePlatformUserReader : IPlatformUserReader
    {
        public Guid? LastTenantId { get; private set; }
        public Guid? LastHistoryUserId { get; private set; }
        public PlatformUserStatusHistoryResult? HistoryResult { get; set; } = new(
            Guid.NewGuid(),
            [new PlatformUserStatusHistoryItemDto(null, UserStatus.Active, DateTimeOffset.UtcNow, "Alta", "Owner")]);

        public Task<PlatformUsersResult> GetUsersAsync(PlatformUsersFilter filter, CancellationToken cancellationToken = default)
            => Task.FromResult(new PlatformUsersResult([], new PlatformPaginationDto(1, 12, 0, 0)));

        public Task<PlatformUserStatusHistoryResult?> GetUserStatusHistoryAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken = default)
        {
            LastTenantId = tenantId;
            LastHistoryUserId = userId;
            return Task.FromResult(HistoryResult is null ? null : HistoryResult with { UserId = userId });
        }
    }
}
