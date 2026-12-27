namespace Stockma.Application.Platform.Activity;

public interface IPlatformActivityReader
{
    Task<PlatformActivityResult> GetActivityAsync(PlatformActivityFilter filter, CancellationToken cancellationToken = default);
}
