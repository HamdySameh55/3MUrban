using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.ToTable("Categories");

        builder.HasKey(c => c.Id);

        builder.Property(c => c.NameEn)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(c => c.NameAr)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(c => c.Slug)
            .IsRequired()
            .HasMaxLength(100)
            .IsUnicode(false);

        builder.HasIndex(c => c.Slug)
            .IsUnique()
            .HasDatabaseName("UQ_Categories_Slug");

        builder.Property(c => c.DescriptionEn)
            .HasColumnType("nvarchar(max)");

        builder.Property(c => c.DescriptionAr)
            .HasColumnType("nvarchar(max)");

        builder.Property(c => c.ImageUrl)
            .HasMaxLength(255)
            .IsUnicode(false);

        builder.Property(c => c.Featured)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(c => c.Order)
            .IsRequired()
            .HasDefaultValue(0);

        builder.Property(c => c.IsActive)
            .IsRequired()
            .HasDefaultValue(true);

        builder.Property(c => c.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Self-referencing FK. SQL Server rejects ON DELETE CASCADE here because
        // the Categories table participates in other cascade paths (Products,
        // ProductColors, ProductVariants and ProductImages). The application must
        // reparent or remove children before deleting a category.
        builder.HasOne(c => c.Parent)
            .WithMany(c => c.Children)
            .HasForeignKey(c => c.ParentId)
            .OnDelete(DeleteBehavior.NoAction);

        // Relationships
        builder.HasMany(c => c.Products)
            .WithOne(p => p.Category)
            .HasForeignKey(p => p.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
