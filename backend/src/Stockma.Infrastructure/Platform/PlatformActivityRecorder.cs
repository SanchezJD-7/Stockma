using Microsoft.EntityFrameworkCore;
using Stockma.Application.Platform.Activity;
using Stockma.Domain.Entities;
using Stockma.Infrastructure.Persistence;

namespace Stockma.Infrastructure.Platform;

public sealed class PlatformActivityRecorder(StockmaDbContext context) : IPlatformActivityRecorder
{
    public async Task RecordAsync(PlatformActivityRecord record, CancellationToken cancellationToken = default)
    {
        var tenantName = await context.Tenants
            .AsNoTracking()
            .IgnoreQueryFilters()
            .Where(t => t.Id == record.TenantId)
            .Select(t => t.Name)
            .SingleOrDefaultAsync(cancellationToken) ?? "Tenant";

        var activity = new PlatformActivityEvent(
            record.TenantId,
            tenantName,
            record.Action,
            record.Detail,
            record.ActorName,
            record.Icon,
            record.OccurredAt);

        context.PlatformActivityEvents.Add(activity);
        await context.SaveChangesAsync(cancellationToken);
    }
}
