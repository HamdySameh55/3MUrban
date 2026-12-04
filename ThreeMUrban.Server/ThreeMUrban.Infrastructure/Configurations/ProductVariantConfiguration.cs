using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class ProductVariantConfiguration : IEntityTypeConfiguration<ProductVariant>
{
    public void Configure(EntityTypeBuilder<ProductVariant> builder)
    {
        builder.ToTable("ProductVariants", table =>
        {
            table.HasCheckConstraint("CK_ProductVariants_StockQuantity", "[StockQuantity] >= 0");
        });

        builder.HasKey(v => v.Id);

        builder.Property(v => v.ProductId)
            .IsRequired();

        builder.Property(v => v.ColorId)
            .IsRequired();

        builder.Property(v => v.SizeId)
            .IsRequired();

        builder.Property(v => v.StockQuantity)
            .IsRequired()
            .HasDefaultValue(0);

        builder.Property(v => v.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        builder.Property(v => v.UpdatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Unique constraint: (productId, colorId, sizeId)
        builder.HasIndex(v => new { v.ProductId, v.ColorId, v.SizeId })
            .IsUnique()
            .HasDatabaseName("UQ_ProductVariants_ColorSize");

        // Relationships
        builder.HasOne(v => v.Product)
            .WithMany(p => p.Variants)
            .HasForeignKey(v => v.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(v => v.Color)
            .WithMany(c => c.Variants)
            .HasForeignKey(v => v.ColorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(v => v.Size)
            .WithMany(s => s.Variants)
            .HasForeignKey(v => v.SizeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(v => v.OrderItems)
            .WithOne(oi => oi.Variant)
            .HasForeignKey(oi => oi.VariantId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasMany(v => v.CartItems)
            .WithOne(ci => ci.Variant)
            .HasForeignKey(ci => ci.VariantId)
            .OnDelete(DeleteBehavior.Restrict);

        // S12: ProductVariant -> ProductColor -> Product ownership is validated in
        // the application layer. No composite foreign key is added in v1.
    }
}
