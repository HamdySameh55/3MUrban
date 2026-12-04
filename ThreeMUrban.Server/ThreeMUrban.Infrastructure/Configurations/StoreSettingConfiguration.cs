using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class StoreSettingConfiguration : IEntityTypeConfiguration<StoreSetting>
{
    public void Configure(EntityTypeBuilder<StoreSetting> builder)
    {
        builder.ToTable("StoreSettings");

        builder.HasKey(ss => ss.Id);

        builder.Property(ss => ss.Key)
            .IsRequired()
            .HasMaxLength(50)
            .IsUnicode(false);

        builder.HasIndex(ss => ss.Key)
            .IsUnique()
            .HasDatabaseName("UQ_StoreSettings_Key");

        builder.Property(ss => ss.NameEn)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(ss => ss.NameAr)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(ss => ss.ValueEn)
            .IsRequired()
            .HasColumnType("nvarchar(max)");

        builder.Property(ss => ss.ValueAr)
            .IsRequired()
            .HasColumnType("nvarchar(max)");

        builder.Property(ss => ss.IsConfigurable)
            .IsRequired()
            .HasDefaultValue(true);

        builder.Property(ss => ss.UpdatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");
    }
}
