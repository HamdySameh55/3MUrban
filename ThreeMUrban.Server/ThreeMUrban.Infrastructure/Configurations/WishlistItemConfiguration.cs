using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class WishlistItemConfiguration : IEntityTypeConfiguration<WishlistItem>
{
    public void Configure(EntityTypeBuilder<WishlistItem> builder)
    {
        builder.ToTable("WishlistItems");

        builder.HasKey(wi => wi.Id);

        builder.Property(wi => wi.UserId)
            .IsRequired();

        builder.Property(wi => wi.ProductId)
            .IsRequired();

        builder.Property(wi => wi.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Unique constraint: (userId, productId)
        builder.HasIndex(wi => new { wi.UserId, wi.ProductId })
            .IsUnique()
            .HasDatabaseName("UQ_WishlistItems_UserProduct");

        // Relationships
        builder.HasOne(wi => wi.User)
            .WithMany(u => u.WishlistItems)
            .HasForeignKey(wi => wi.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(wi => wi.Product)
            .WithMany(p => p.WishlistItems)
            .HasForeignKey(wi => wi.ProductId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
