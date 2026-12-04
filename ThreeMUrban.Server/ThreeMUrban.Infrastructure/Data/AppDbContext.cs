using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Core.Entities;

namespace ThreeMUrban.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // Core entities
    public DbSet<User> Users { get; set; }
    public DbSet<Category> Categories { get; set; }
    public DbSet<Product> Products { get; set; }
    public DbSet<ProductColor> ProductColors { get; set; }
    public DbSet<Size> Sizes { get; set; }
    public DbSet<ProductVariant> ProductVariants { get; set; }
    public DbSet<ProductImage> ProductImages { get; set; }

    // Address and Order entities
    public DbSet<Address> Addresses { get; set; }
    public DbSet<Order> Orders { get; set; }
    public DbSet<OrderItem> OrderItems { get; set; }
    public DbSet<OrderStatusHistory> OrderStatusHistory { get; set; }

    // Customer entities
    public DbSet<WishlistItem> WishlistItems { get; set; }
    public DbSet<Cart> Carts { get; set; }
    public DbSet<CartItem> CartItems { get; set; }
    public DbSet<CartMergeOperation> CartMergeOperations { get; set; }

    // Configuration entities
    public DbSet<ShippingMethod> ShippingMethods { get; set; }
    public DbSet<StoreSetting> StoreSettings { get; set; }

    // CMS entities
    public DbSet<HeroSlide> HeroSlides { get; set; }
    public DbSet<Announcement> Announcements { get; set; }

    // Size guide
    public DbSet<SizeGuide> SizeGuides { get; set; }
    public DbSet<SizeGuideCategory> SizeGuideCategories { get; set; }
    public DbSet<SizeGuideMeasurement> SizeGuideMeasurements { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Apply all entity configurations from this assembly
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}