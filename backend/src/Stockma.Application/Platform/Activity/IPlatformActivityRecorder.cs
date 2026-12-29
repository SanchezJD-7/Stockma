namespace Stockma.Application.Platform.Activity;

public interface IPlatformActivityRecorder
{
    Task RecordAsync(PlatformActivityRecord record, CancellationToken cancellationToken = default);
}

public sealed record PlatformActivityRecord(
    Guid TenantId,
    string Action,
    string Detail,
    string ActorName,
    string Icon,
    DateTimeOffset OccurredAt);
