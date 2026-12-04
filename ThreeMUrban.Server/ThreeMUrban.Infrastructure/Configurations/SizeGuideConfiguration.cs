using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class SizeGuideConfiguration : IEntityTypeConfiguration<SizeGuide>
{
    public void Configure(EntityTypeBuilder<SizeGuide> builder)
    {
        builder.ToTable("SizeGuides");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.TitleEn).IsRequired().HasMaxLength(200);
        builder.Property(s => s.TitleAr).IsRequired().HasMaxLength(200);
        builder.Property(s => s.DescriptionEn).HasMaxLength(1000);
        builder.Property(s => s.DescriptionAr).HasMaxLength(1000);
        builder.Property(s => s.ImageUrl).HasMaxLength(255).IsUnicode(false);
        builder.Property(s => s.StorageKey).HasMaxLength(500).IsUnicode(false);
        builder.Property(s => s.DisplayOrder).IsRequired().HasDefaultValue(0);
        builder.Property(s => s.IsActive).IsRequired().HasDefaultValue(true);
        builder.Property(s => s.CreatedAt).IsRequired().HasDefaultValueSql("GETDATE()");
        builder.Property(s => s.UpdatedAt).IsRequired().HasDefaultValueSql("GETDATE()");

        builder.HasMany(s => s.Categories).WithOne(c => c.SizeGuide).HasForeignKey(c => c.SizeGuideId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(s => s.Measurements).WithOne(m => m.SizeGuide).HasForeignKey(m => m.SizeGuideId).OnDelete(DeleteBehavior.Cascade);
    }
}