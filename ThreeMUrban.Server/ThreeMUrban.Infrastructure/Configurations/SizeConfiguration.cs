using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class SizeConfiguration : IEntityTypeConfiguration<Size>
{
    public void Configure(EntityTypeBuilder<Size> builder)
    {
        builder.ToTable("Sizes");

        builder.HasKey(s => s.Id);

        builder.Property(s => s.SizeCode)
            .IsRequired()
            .HasMaxLength(10)
            .IsUnicode(false);

        builder.HasIndex(s => s.SizeCode)
            .IsUnique()
            .HasDatabaseName("UQ_Sizes_SizeCode");

        builder.Property(s => s.SizeNameEn)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(s => s.SizeNameAr)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(s => s.IsNumeric)
            .IsRequired()
            .HasDefaultValue(false);

        // Relationships
        builder.HasMany(s => s.Variants)
            .WithOne(v => v.Size)
            .HasForeignKey(v => v.SizeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
