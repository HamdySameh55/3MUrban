using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Infrastructure.Configurations;

public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable("Products", table =>
        {
            table.HasCheckConstraint("CK_Products_Price", "[Price] >= 0");
            table.HasCheckConstraint("CK_Products_CompareAtPrice", "[CompareAtPrice] IS NULL OR [CompareAtPrice] > [Price]");
            table.HasCheckConstraint("CK_Products_Status", "[Status] IN ('active', 'draft', 'archived')");
        });

        builder.HasKey(p => p.Id);

        builder.Property(p => p.CategoryId)
            .IsRequired();

        builder.Property(p => p.Slug)
            .IsRequired()
            .HasMaxLength(200)
            .IsUnicode(false);

        builder.HasIndex(p => p.Slug)
            .IsUnique()
            .HasDatabaseName("UQ_Products_Slug");

        builder.Property(p => p.NameEn)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(p => p.NameAr)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(p => p.ShortDescriptionEn)
            .HasColumnType("nvarchar(max)");

        builder.Property(p => p.ShortDescriptionAr)
            .HasColumnType("nvarchar(max)");

        builder.Property(p => p.DescriptionEn)
            .IsRequired()
            .HasColumnType("nvarchar(max)");

        builder.Property(p => p.DescriptionAr)
            .IsRequired()
            .HasColumnType("nvarchar(max)");

        builder.Property(p => p.Price)
            .IsRequired()
            .HasColumnType("decimal(18,2)");

        builder.Property(p => p.CompareAtPrice)
            .HasColumnType("decimal(18,2)");

        builder.Property(p => p.MaterialEn)
            .HasMaxLength(200);

        builder.Property(p => p.MaterialAr)
            .HasMaxLength(200);

        builder.Property(p => p.IsNew)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(p => p.IsBestSeller)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(p => p.IsFeatured)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(p => p.SizeChartEnabled)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(p => p.Status)
            .IsRequired()
            .HasConversion(EnumValueConverters.LowerCase<ProductStatus>())
            .HasMaxLength(50)
            .IsUnicode(false)
            .HasDefaultValueSql("'active'");

        builder.Property(p => p.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        builder.Property(p => p.UpdatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Relationships
        builder.HasOne(p => p.Category)
            .WithMany(c => c.Products)
            .HasForeignKey(p => p.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(p => p.Colors)
            .WithOne(c => c.Product)
            .HasForeignKey(c => c.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(p => p.Variants)
            .WithOne(v => v.Product)
            .HasForeignKey(v => v.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(p => p.Images)
            .WithOne(i => i.Product)
            .HasForeignKey(i => i.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(p => p.OrderItems)
            .WithOne(oi => oi.Product)
            .HasForeignKey(oi => oi.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(p => p.CartItems)
            .WithOne(ci => ci.Product)
            .HasForeignKey(ci => ci.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(p => p.WishlistItems)
            .WithOne(wi => wi.Product)
            .HasForeignKey(wi => wi.ProductId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
