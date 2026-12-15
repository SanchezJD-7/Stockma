using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Stockma.Domain.Entities;

namespace Stockma.Infrastructure.Persistence.Configurations;

public sealed class PlatformPaymentConfiguration : IEntityTypeConfiguration<PlatformPayment>
{
    public void Configure(EntityTypeBuilder<PlatformPayment> builder)
    {
        builder.ToTable("platform_payments");
        builder.HasKey(payment => payment.Id);

        builder.Property(payment => payment.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(payment => payment.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(payment => payment.Date).HasColumnName("date").IsRequired();
        builder.Property(payment => payment.Concept).HasColumnName("concept").HasMaxLength(200).IsRequired();
        builder.Property(payment => payment.Method).HasColumnName("method").HasConversion<int>().IsRequired();
        builder.Property(payment => payment.Brand).HasColumnName("brand").HasMaxLength(50);
        builder.Property(payment => payment.MaskedAccount).HasColumnName("masked_account").HasMaxLength(50);
        builder.Property(payment => payment.Reference).HasColumnName("reference").HasMaxLength(100).IsRequired();
        builder.Property(payment => payment.AmountCop).HasColumnName("amount_cop").IsRequired();
        builder.Property(payment => payment.Status).HasColumnName("status").HasConversion<int>().IsRequired();
        builder.Property(payment => payment.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasOne<Tenant>().WithMany().HasForeignKey(payment => payment.TenantId).OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(payment => new { payment.Date, payment.Status, payment.Method, payment.TenantId, payment.Reference }).HasDatabaseName("ix_platform_payments_date_status_method_tenant_id_reference");
        builder.HasIndex(payment => new { payment.Date, payment.Id }).HasDatabaseName("ix_platform_payments_date_id");
        builder.HasIndex(payment => new { payment.TenantId, payment.Date }).HasDatabaseName("ix_platform_payments_tenant_id_date");
        builder.HasIndex(payment => new { payment.Status, payment.Date }).HasDatabaseName("ix_platform_payments_status_date");
    }
}
