using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> builder)
    {
        builder.ToTable("OrderItems", table =>
        {
            table.HasCheckConstraint("CK_OrderItems_ProductPriceSnapshot", "[ProductPriceSnapshot] >= 0");
            table.HasCheckConstraint("CK_OrderItems_Quantity", "[Quantity] > 0");
            table.HasCheckConstraint(
                "CK_OrderItems_HexSnapshot",
                "[HexSnapshot] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");
        });

        builder.HasKey(oi => oi.Id);

        builder.Property(oi => oi.OrderId)
            .IsRequired();

        builder.Property(oi => oi.ProductId)
            .IsRequired();

        builder.Property(oi => oi.VariantId);

        builder.Property(oi => oi.ProductPriceSnapshot)
            .IsRequired()
            .HasColumnType("decimal(18,2)");

        builder.Property(oi => oi.Quantity)
            .IsRequired();

        builder.Property(oi => oi.SizeSnapshot)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(oi => oi.ColorEnSnapshot)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(oi => oi.ColorArSnapshot)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(oi => oi.HexSnapshot)
            .IsRequired()
            .HasMaxLength(7)
            .IsUnicode(false);

        builder.Property(oi => oi.ImageSnapshot)
            .IsRequired()
            .HasMaxLength(255)
            .IsUnicode(false);

        builder.Property(oi => oi.ProductNameEnSnapshot)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(oi => oi.ProductNameArSnapshot)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(oi => oi.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Relationships
        builder.HasOne(oi => oi.Order)
            .WithMany(o => o.Items)
            .HasForeignKey(oi => oi.OrderId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(oi => oi.Product)
            .WithMany(p => p.OrderItems)
            .HasForeignKey(oi => oi.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(oi => oi.Variant)
            .WithMany(v => v.OrderItems)
            .HasForeignKey(oi => oi.VariantId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
