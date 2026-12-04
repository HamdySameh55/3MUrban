using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Infrastructure.Configurations;

public class OrderStatusHistoryConfiguration : IEntityTypeConfiguration<OrderStatusHistory>
{
    public void Configure(EntityTypeBuilder<OrderStatusHistory> builder)
    {
        builder.ToTable("OrderStatusHistory", table =>
        {
            table.HasCheckConstraint(
                "CK_OrderStatusHistory_Status",
                "[Status] IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')");
        });

        builder.HasKey(osh => osh.Id);

        builder.Property(osh => osh.OrderId)
            .IsRequired();

        builder.Property(osh => osh.Status)
            .IsRequired()
            .HasConversion(EnumValueConverters.LowerCase<OrderStatus>())
            .HasMaxLength(50)
            .IsUnicode(false);

        builder.Property(osh => osh.ChangedBy)
            .HasMaxLength(100);

        builder.Property(osh => osh.ChangedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        builder.Property(osh => osh.ChangeNotes)
            .HasColumnType("nvarchar(max)");

        // Relationships
        builder.HasOne(osh => osh.Order)
            .WithMany(o => o.StatusHistory)
            .HasForeignKey(osh => osh.OrderId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
