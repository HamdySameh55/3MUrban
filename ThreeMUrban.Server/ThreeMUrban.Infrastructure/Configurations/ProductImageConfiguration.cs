using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class ProductImageConfiguration : IEntityTypeConfiguration<ProductImage>
{
    public void Configure(EntityTypeBuilder<ProductImage> builder)
    {
        builder.ToTable("ProductImages");

        builder.HasKey(i => i.Id);

        builder.Property(i => i.ProductId)
            .IsRequired();

        builder.Property(i => i.ColorId);

        builder.Property(i => i.ImageUrl)
            .IsRequired()
            .HasMaxLength(255)
            .IsUnicode(false);

        // S1: every image managed through IImageStorageService has a storage key.
        builder.Property(i => i.StorageKey)
            .IsRequired()
            .HasMaxLength(500)
            .IsUnicode(false);

        builder.Property(i => i.IsPrimary)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(i => i.DisplayOrder)
            .IsRequired()
            .HasDefaultValue(0);

        builder.Property(i => i.IsActive)
            .IsRequired()
            .HasDefaultValue(true);

        builder.Property(i => i.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Relationships
        builder.HasOne(i => i.Product)
            .WithMany(p => p.Images)
            .HasForeignKey(i => i.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(i => i.Color)
            .WithMany(c => c.Images)
            .HasForeignKey(i => i.ColorId)
            .OnDelete(DeleteBehavior.Restrict);

        // Filtered unique indexes for primary images.
        // General primary: at most one per product (ColorId IS NULL).
        builder.HasIndex(i => new { i.ProductId, i.IsPrimary })
            .HasFilter("[IsPrimary] = 1 AND [ColorId] IS NULL")
            .IsUnique()
            .HasDatabaseName("UQ_ProductImages_GeneralPrimary");

        // Color primary: at most one per product/color (ColorId IS NOT NULL).
        builder.HasIndex(i => new { i.ProductId, i.ColorId, i.IsPrimary })
            .HasFilter("[IsPrimary] = 1 AND [ColorId] IS NOT NULL")
            .IsUnique()
            .HasDatabaseName("UQ_ProductImages_ColorPrimary");
    }
}
