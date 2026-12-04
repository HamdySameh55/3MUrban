using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class CartItemConfiguration : IEntityTypeConfiguration<CartItem>
{
    public void Configure(EntityTypeBuilder<CartItem> builder)
    {
        builder.ToTable("CartItems", table =>
        {
            table.HasCheckConstraint("CK_CartItems_Quantity", "[Quantity] > 0 AND [Quantity] <= 10");
            table.HasCheckConstraint("CK_CartItems_PriceSnapshot", "[PriceSnapshot] >= 0");
            table.HasCheckConstraint(
                "CK_CartItems_HexSnapshot",
                "[HexSnapshot] IS NULL OR [HexSnapshot] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");
        });

        builder.HasKey(ci => ci.Id);

        builder.Property(ci => ci.CartId)
            .IsRequired();

        builder.Property(ci => ci.ProductId)
            .IsRequired();

        builder.Property(ci => ci.VariantId)
            .IsRequired();

        builder.Property(ci => ci.Quantity)
            .IsRequired();

        builder.Property(ci => ci.PriceSnapshot)
            .IsRequired()
            .HasColumnType("decimal(18,2)");

        builder.Property(ci => ci.SizeSnapshot)
            .HasMaxLength(50);

        builder.Property(ci => ci.ColorEnSnapshot)
            .HasMaxLength(50);

        builder.Property(ci => ci.ColorArSnapshot)
            .HasMaxLength(50);

        builder.Property(ci => ci.HexSnapshot)
            .HasMaxLength(7)
            .IsUnicode(false);

        builder.Property(ci => ci.ImageSnapshot)
            .HasMaxLength(255)
            .IsUnicode(false);

        builder.Property(ci => ci.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        builder.Property(ci => ci.LastModifiedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Unique constraint: (cartId, variantId)
        builder.HasIndex(ci => new { ci.CartId, ci.VariantId })
            .IsUnique()
            .HasDatabaseName("UQ_CartItems_CartVariant");

        // Relationships
        builder.HasOne(ci => ci.Cart)
            .WithMany(c => c.Items)
            .HasForeignKey(ci => ci.CartId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(ci => ci.Product)
            .WithMany(p => p.CartItems)
            .HasForeignKey(ci => ci.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(ci => ci.Variant)
            .WithMany(v => v.CartItems)
            .HasForeignKey(ci => ci.VariantId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
