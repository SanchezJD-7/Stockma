namespace Stockma.Application.Platform.Tenants;

public interface IPlatformTenantDirectoryReader
{
    Task<PlatformTenantsResult> GetTenantsAsync(PlatformTenantsFilter filter, CancellationToken cancellationToken = default);
}
