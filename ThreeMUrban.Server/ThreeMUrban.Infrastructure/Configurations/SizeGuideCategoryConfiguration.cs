using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Configurations;

public class SizeGuideCategoryConfiguration : IEntityTypeConfiguration<SizeGuideCategory>
{
    public void Configure(EntityTypeBuilder<SizeGuideCategory> builder)
    {
        builder.ToTable("SizeGuideCategories");
        builder.HasKey(s => new { s.SizeGuideId, s.CategoryId });
        builder.HasOne(s => s.Category).WithMany().HasForeignKey(s => s.CategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}