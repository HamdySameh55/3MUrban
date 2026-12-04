using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class ProductColorConfiguration : IEntityTypeConfiguration<ProductColor>
{
    public void Configure(EntityTypeBuilder<ProductColor> builder)
    {
        builder.ToTable("ProductColors", table =>
        {
            table.HasCheckConstraint(
                "CK_ProductColors_Hex",
                "[Hex] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");
        });

        builder.HasKey(pc => pc.Id);

        builder.Property(pc => pc.ProductId)
            .IsRequired();

        builder.Property(pc => pc.ColorEn)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(pc => pc.ColorAr)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(pc => pc.Hex)
            .IsRequired()
            .HasMaxLength(7)
            .IsUnicode(false);

        builder.Property(pc => pc.ImageMain)
            .HasMaxLength(255)
            .IsUnicode(false);

        builder.Property(pc => pc.IsActive)
            .IsRequired()
            .HasDefaultValue(true);

        builder.Property(pc => pc.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Unique constraint: (productId, colorEn)
        builder.HasIndex(pc => new { pc.ProductId, pc.ColorEn })
            .IsUnique()
            .HasDatabaseName("UQ_ProductColors_ProductColor");

        // Relationships
        builder.HasOne(pc => pc.Product)
            .WithMany(p => p.Colors)
            .HasForeignKey(pc => pc.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(pc => pc.Variants)
            .WithOne(v => v.Color)
            .HasForeignKey(v => v.ColorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(pc => pc.Images)
            .WithOne(i => i.Color)
            .HasForeignKey(i => i.ColorId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
