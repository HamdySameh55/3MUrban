using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Infrastructure.Configurations;

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> builder)
    {
        builder.ToTable("Orders", table =>
        {
            table.HasCheckConstraint("CK_Orders_Subtotal", "[Subtotal] >= 0");
            table.HasCheckConstraint("CK_Orders_Shipping", "[Shipping] >= 0");
            table.HasCheckConstraint("CK_Orders_Discount", "[Discount] >= 0");
            table.HasCheckConstraint("CK_Orders_ShippingCost", "[ShippingCost] >= 0");
            table.HasCheckConstraint("CK_Orders_Total", "[Total] = [Subtotal] + [Shipping] - [Discount]");
            table.HasCheckConstraint("CK_Orders_PaymentMethod", "[PaymentMethod] = 'cod'");
            table.HasCheckConstraint("CK_Orders_PaymentStatus", "[PaymentStatus] IN ('pending', 'paid')");
            table.HasCheckConstraint("CK_Orders_Status", "[Status] IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')");
            table.HasCheckConstraint("CK_Orders_ShippingMethod", "[ShippingMethod] IN ('standard', 'express', 'pending', 'confirmed')");
            table.HasCheckConstraint("CK_Orders_ShippingAddressCountry", "[ShippingAddressCountry] = 'Egypt'");
            table.HasCheckConstraint(
                "CK_Orders_GuestAccessToken",
                "([IsGuest] = 0 AND [GuestAccessTokenHash] IS NULL) OR ([IsGuest] = 1 AND [GuestAccessTokenHash] IS NOT NULL)");
        });

        builder.HasKey(o => o.Id);

        builder.Property(o => o.UserId);

        builder.Property(o => o.CustomerName)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(o => o.CustomerEmail)
            .IsRequired()
            .HasMaxLength(150)
            .IsUnicode(false);

        builder.Property(o => o.Phone)
            .IsRequired()
            .HasMaxLength(20)
            .IsUnicode(false);

        builder.Property(o => o.Subtotal)
            .IsRequired()
            .HasColumnType("decimal(18,2)");

        builder.Property(o => o.Shipping)
            .IsRequired()
            .HasColumnType("decimal(18,2)")
            .HasDefaultValue(0);

        builder.Property(o => o.Discount)
            .IsRequired()
            .HasColumnType("decimal(18,2)")
            .HasDefaultValue(0);

        builder.Property(o => o.Total)
            .IsRequired()
            .HasColumnType("decimal(18,2)");

        builder.Property(o => o.PaymentMethod)
            .IsRequired()
            .HasMaxLength(50)
            .IsUnicode(false)
            .HasDefaultValue("cod");

        builder.Property(o => o.PaymentStatus)
            .IsRequired()
            .HasConversion(EnumValueConverters.LowerCase<PaymentStatus>())
            .HasMaxLength(50)
            .IsUnicode(false)
            .HasDefaultValueSql("'pending'");

        builder.Property(o => o.Status)
            .IsRequired()
            .HasConversion(EnumValueConverters.LowerCase<OrderStatus>())
            .HasMaxLength(50)
            .IsUnicode(false)
            .HasDefaultValueSql("'pending'");

        builder.Property(o => o.ShippingMethod)
            .IsRequired()
            .HasMaxLength(50)
            .IsUnicode(false)
            .HasDefaultValue("standard");

        builder.Property(o => o.ShippingCost)
            .IsRequired()
            .HasColumnType("decimal(18,2)")
            .HasDefaultValue(0);

        builder.Property(o => o.TrackingNumber)
            .HasMaxLength(50)
            .IsUnicode(false);

        builder.HasIndex(o => o.TrackingNumber)
            .IsUnique()
            .HasFilter("[TrackingNumber] IS NOT NULL")
            .HasDatabaseName("UQ_Orders_TrackingNumber");

        builder.Property(o => o.GuestAccessTokenHash)
            .HasMaxLength(255)
            .IsUnicode(false);

        builder.Property(o => o.IsGuest)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(o => o.OrderDate)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        builder.Property(o => o.ShippedAt);
        builder.Property(o => o.DeliveredAt);
        builder.Property(o => o.CancelledAt);

        // Embedded shipping address snapshot. These values are copied at order
        // creation and must not be derived from the current customer address.
        builder.Property(o => o.ShippingAddressLine1)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(o => o.ShippingAddressLine2)
            .HasMaxLength(200);

        builder.Property(o => o.ShippingAddressCity)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(o => o.ShippingAddressCountry)
            .IsRequired()
            .HasMaxLength(50)
            .HasDefaultValue("Egypt");

        builder.Property(o => o.ShippingAddressPostalCode)
            .HasMaxLength(10)
            .IsUnicode(false);

        builder.Property(o => o.ShippingAddressGovernorate)
            .HasMaxLength(100);

        builder.Property(o => o.Notes)
            .HasMaxLength(1000);

        // Relationships
        builder.HasOne(o => o.User)
            .WithMany(u => u.Orders)
            .HasForeignKey(o => o.UserId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasMany(o => o.Items)
            .WithOne(oi => oi.Order)
            .HasForeignKey(oi => oi.OrderId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(o => o.StatusHistory)
            .WithOne(osh => osh.Order)
            .HasForeignKey(osh => osh.OrderId)
            .OnDelete(DeleteBehavior.Cascade);

        // Orders store a shipping-method code and the charged shipping amount as
        // snapshots. They do not hold a FK to ShippingMethods, so changing or
        // deactivating a shipping method cannot rewrite historical orders.
    }
}
