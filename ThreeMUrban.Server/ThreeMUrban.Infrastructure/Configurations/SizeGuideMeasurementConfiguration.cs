using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class SizeGuideMeasurementConfiguration : IEntityTypeConfiguration<SizeGuideMeasurement>
{
    public void Configure(EntityTypeBuilder<SizeGuideMeasurement> builder)
    {
        builder.ToTable("SizeGuideMeasurements");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.SizeLabel).IsRequired().HasMaxLength(50);
        builder.Property(m => m.MeasurementNameEn).IsRequired().HasMaxLength(100);
        builder.Property(m => m.MeasurementNameAr).IsRequired().HasMaxLength(100);
        builder.Property(m => m.Value).IsRequired().HasMaxLength(100);
        builder.Property(m => m.DisplayOrder).IsRequired().HasDefaultValue(0);
    }
}