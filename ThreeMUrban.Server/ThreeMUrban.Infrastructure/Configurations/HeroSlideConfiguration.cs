using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class HeroSlideConfiguration : IEntityTypeConfiguration<HeroSlide>
{
    public void Configure(EntityTypeBuilder<HeroSlide> builder)
    {
        builder.ToTable("HeroSlides");

        builder.HasKey(h => h.Id);

        builder.Property(h => h.ImageUrl).IsRequired().HasMaxLength(255).IsUnicode(false);
        builder.Property(h => h.StorageKey).IsRequired().HasMaxLength(500).IsUnicode(false);
        builder.Property(h => h.TitleEn).IsRequired().HasMaxLength(200);
        builder.Property(h => h.TitleAr).IsRequired().HasMaxLength(200);
        builder.Property(h => h.SubtitleEn).HasMaxLength(500);
        builder.Property(h => h.SubtitleAr).HasMaxLength(500);
        builder.Property(h => h.CtaTextEn).HasMaxLength(100);
        builder.Property(h => h.CtaTextAr).HasMaxLength(100);
        builder.Property(h => h.CtaUrl).HasMaxLength(500).IsUnicode(false);
        builder.Property(h => h.DisplayOrder).IsRequired().HasDefaultValue(0);
        builder.Property(h => h.IsActive).IsRequired().HasDefaultValue(true);
        builder.Property(h => h.CreatedAt).IsRequired().HasDefaultValueSql("GETDATE()");
        builder.Property(h => h.UpdatedAt).IsRequired().HasDefaultValueSql("GETDATE()");
    }
}