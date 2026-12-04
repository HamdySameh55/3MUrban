using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class AddressConfiguration : IEntityTypeConfiguration<Address>
{
    public void Configure(EntityTypeBuilder<Address> builder)
    {
        builder.ToTable("Addresses", table =>
        {
            table.HasCheckConstraint("CK_Addresses_Country", "[Country] = 'Egypt'");
        });

        builder.HasKey(a => a.Id);

        builder.Property(a => a.UserId)
            .IsRequired();

        builder.Property(a => a.FullName)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(a => a.Phone)
            .IsRequired()
            .HasMaxLength(20)
            .IsUnicode(false);

        builder.Property(a => a.Country)
            .IsRequired()
            .HasMaxLength(50)
            .HasDefaultValue("Egypt");

        builder.Property(a => a.Governorate)
            .IsRequired()
            .HasMaxLength(50)
            .HasDefaultValue("Egypt");

        builder.Property(a => a.City)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(a => a.District)
            .HasMaxLength(100);

        builder.Property(a => a.Street)
            .HasMaxLength(200);

        builder.Property(a => a.Building)
            .HasMaxLength(50);

        builder.Property(a => a.Apartment)
            .HasMaxLength(50);

        builder.Property(a => a.Landmark)
            .HasMaxLength(100);

        builder.Property(a => a.PostalCode)
            .HasMaxLength(10)
            .IsUnicode(false);

        builder.Property(a => a.IsDefault)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(a => a.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Relationships
        builder.HasOne(a => a.User)
            .WithMany(u => u.Addresses)
            .HasForeignKey(a => a.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
