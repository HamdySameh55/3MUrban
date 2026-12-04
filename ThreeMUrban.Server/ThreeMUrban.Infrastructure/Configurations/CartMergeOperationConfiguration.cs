using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class CartMergeOperationConfiguration : IEntityTypeConfiguration<CartMergeOperation>
{
    public void Configure(EntityTypeBuilder<CartMergeOperation> builder)
    {
        builder.ToTable("CartMergeOperations", table =>
        {
            table.HasCheckConstraint("CK_CartMergeOperations_Status", "[Status] = 'completed'");
        });

        builder.HasKey(cmo => cmo.Id);

        builder.Property(cmo => cmo.UserId)
            .IsRequired();

        builder.Property(cmo => cmo.MergeOperationId)
            .IsRequired()
            .HasMaxLength(36)
            .IsUnicode(false);

        builder.Property(cmo => cmo.RequestFingerprint)
            .IsRequired()
            .HasMaxLength(64)
            .IsUnicode(false);

        builder.Property(cmo => cmo.Status)
            .IsRequired()
            .HasMaxLength(20)
            .IsUnicode(false)
            .HasDefaultValue("completed");

        builder.Property(cmo => cmo.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        builder.Property(cmo => cmo.CompletedAt)
            .IsRequired()
            .HasDefaultValueSql("GETDATE()");

        // Idempotency key: a client-generated UUID is unique per user.
        builder.HasIndex(cmo => new { cmo.UserId, cmo.MergeOperationId })
            .IsUnique()
            .HasDatabaseName("UQ_CartMergeOperations_UserOperation");

        // Relationships
        builder.HasOne(cmo => cmo.User)
            .WithMany(u => u.CartMergeOperations)
            .HasForeignKey(cmo => cmo.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
