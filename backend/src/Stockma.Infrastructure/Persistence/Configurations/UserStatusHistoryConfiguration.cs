using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Stockma.Domain.Entities;
using Stockma.Infrastructure.Identity;

namespace Stockma.Infrastructure.Persistence.Configurations;

public sealed class UserStatusHistoryConfiguration : IEntityTypeConfiguration<UserStatusHistory>
{
    public void Configure(EntityTypeBuilder<UserStatusHistory> builder)
    {
        builder.ToTable("user_status_history");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(x => x.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(x => x.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(x => x.FromStatus).HasColumnName("from_status").HasConversion<int?>();
        builder.Property(x => x.ToStatus).HasColumnName("to_status").HasConversion<int>().IsRequired();
        builder.Property(x => x.Reason).HasColumnName("reason").HasMaxLength(500).IsRequired();
        builder.Property(x => x.ActorName).HasColumnName("actor_name").HasMaxLength(200).IsRequired();
        builder.Property(x => x.OccurredAt).HasColumnName("occurred_at").IsRequired();

        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new { x.UserId, x.OccurredAt }).HasDatabaseName("ix_user_status_history_user_id_occurred_at");
        builder.HasIndex(x => new { x.TenantId, x.OccurredAt }).HasDatabaseName("ix_user_status_history_tenant_id_occurred_at");
    }
}
