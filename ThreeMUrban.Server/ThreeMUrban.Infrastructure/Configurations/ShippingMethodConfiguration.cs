using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class ShippingMethodConfiguration : IEntityTypeConfiguration<ShippingMethod>
{
    public void Configure(EntityTypeBuilder<ShippingMethod> builder)
    {
        builder.ToTable("ShippingMethods", table =>
        {
            table.HasCheckConstraint("CK_ShippingMethods_Cost", "[Cost] >= 0");
        });

        builder.HasKey(sm => sm.Id);

        builder.Property(sm => sm.Code)
            .IsRequired()
            .HasMaxLength(50)
            .IsUnicode(false);

        builder.HasIndex(sm => sm.Code)
            .IsUnique()
            .HasDatabaseName("UQ_ShippingMethods_Code");

        builder.Property(sm => sm.NameEn)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(sm => sm.NameAr)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(sm => sm.Cost)
            .IsRequired()
            .HasColumnType("decimal(18,2)")
            .HasDefaultValue(0);

        builder.Property(sm => sm.DeliveryTime)
            .HasMaxLength(20)
            .IsUnicode(false);

        builder.Property(sm => sm.IsActive)
            .IsRequired()
            .HasDefaultValue(true);
    }
}
