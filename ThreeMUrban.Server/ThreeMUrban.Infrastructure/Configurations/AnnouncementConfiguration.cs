using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class AnnouncementConfiguration : IEntityTypeConfiguration<Announcement>
{
    public void Configure(EntityTypeBuilder<Announcement> builder)
    {
        builder.ToTable("Announcements");

        builder.HasKey(a => a.Id);

        builder.Property(a => a.MessageEn).IsRequired().HasMaxLength(500);
        builder.Property(a => a.MessageAr).IsRequired().HasMaxLength(500);
        builder.Property(a => a.DisplayOrder).IsRequired().HasDefaultValue(0);
        builder.Property(a => a.IsActive).IsRequired().HasDefaultValue(true);
        builder.Property(a => a.CreatedAt).IsRequired().HasDefaultValueSql("GETDATE()");
        builder.Property(a => a.UpdatedAt).IsRequired().HasDefaultValueSql("GETDATE()");
    }
}