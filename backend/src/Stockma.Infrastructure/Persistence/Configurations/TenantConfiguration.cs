using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Stockma.Domain.Entities;
using Stockma.Domain.Enums;

namespace Stockma.Infrastructure.Persistence.Configurations;

public sealed class TenantConfiguration : IEntityTypeConfiguration<Tenant>
{
    public void Configure(EntityTypeBuilder<Tenant> builder)
    {
        builder.ToTable("tenants");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(t => t.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(t => t.BusinessType).HasColumnName("business_type").HasMaxLength(100);
        builder.Property(t => t.Plan).HasColumnName("plan").HasMaxLength(100);
        builder.Property(t => t.Status).HasColumnName("status").HasConversion<int>().HasDefaultValue(TenantStatus.Active);
        builder.Property(t => t.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");
        builder.Property(t => t.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("now()");
        builder.Property(t => t.LastActivityAt).HasColumnName("last_activity_at");
        builder.Property(t => t.City).HasColumnName("city").HasMaxLength(150);
        builder.Property(t => t.ContactPhone).HasColumnName("contact_phone").HasMaxLength(50);
        builder.HasOne(t => t.Settings).WithOne().HasForeignKey<TenantSettings>(s => s.TenantId).OnDelete(DeleteBehavior.Cascade);
    }
}
