using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Stockma.Domain.Entities;

namespace Stockma.Infrastructure.Persistence.Configurations;

public sealed class PlatformActivityEventConfiguration : IEntityTypeConfiguration<PlatformActivityEvent>
{
    public void Configure(EntityTypeBuilder<PlatformActivityEvent> builder)
    {
        builder.ToTable("platform_activity_events");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(x => x.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(x => x.TenantName).HasColumnName("tenant_name").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Action).HasColumnName("action").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Detail).HasColumnName("detail").HasMaxLength(1000).IsRequired();
        builder.Property(x => x.ActorName).HasColumnName("actor_name").HasMaxLength(200).IsRequired();
        builder.Property(x => x.Icon).HasColumnName("icon").HasMaxLength(100).IsRequired();
        builder.Property(x => x.OccurredAt).HasColumnName("occurred_at").IsRequired();

        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => x.OccurredAt).IsDescending().HasDatabaseName("ix_platform_activity_events_occurred_at");
        builder.HasIndex(x => new { x.TenantId, x.OccurredAt }).IsDescending(false, true).HasDatabaseName("ix_platform_activity_events_tenant_id_occurred_at");
    }
}
