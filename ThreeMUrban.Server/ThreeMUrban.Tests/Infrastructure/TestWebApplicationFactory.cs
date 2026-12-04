using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ThreeMUrban.Application.Orders.Interfaces;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Tests.Infrastructure;

/// <summary>
/// Integration test server factory.
/// Configures InMemory database and test settings without modifying production API project.
/// </summary>
public class TestWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = $"TestDb_{Guid.NewGuid():N}";
    private readonly RecordingOrderNotificationService _orderNotifications = new();

    public RecordingOrderNotificationService OrderNotifications => _orderNotifications;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:DefaultConnection", "Server=localhost;Database=Test_Dev;");
        builder.UseSetting("Jwt:Key", "TESTING_SECRET_KEY_32CHARS_MINIMUM_FOR_TESTS_ONLY");
        builder.UseSetting("Jwt:Issuer", "ThreeMUrban");
        builder.UseSetting("Jwt:Audience", "ThreeMUrban");
        builder.UseSetting("Cors:AllowedOrigins:0", "http://localhost:5173");
        builder.UseSetting("RateLimit:Auth:PermitLimit", "1000");   // high limit so tests are not throttled
        builder.UseSetting("AdminBootstrap:Email", "bootstrap@test.com");
        builder.UseSetting("AdminBootstrap:Password", "Bootstrap1!Test");

        builder.ConfigureServices(services =>
        {
            // Remove existing SQL Server DbContext registration
            var descriptors = services.Where(d =>
                d.ServiceType == typeof(DbContextOptions<AppDbContext>) ||
                d.ServiceType == typeof(DbContextOptions) ||
                d.ServiceType == typeof(AppDbContext)).ToList();

            foreach (var d in descriptors)
                services.Remove(d);

            // Create an isolated internal service provider for InMemory EF Core to prevent provider collision
            var inMemoryServiceProvider = new ServiceCollection()
                .AddEntityFrameworkInMemoryDatabase()
                .BuildServiceProvider();

            services.AddDbContext<AppDbContext>(options =>
            {
                options.UseInMemoryDatabase(_dbName);
                options.UseInternalServiceProvider(inMemoryServiceProvider);
            });

            // Never call the real Formspree endpoint from automated tests.
            var notificationDescriptors = services
                .Where(d => d.ServiceType == typeof(IOrderNotificationService))
                .ToList();
            foreach (var descriptor in notificationDescriptors)
                services.Remove(descriptor);

            services.AddSingleton(_orderNotifications);
            services.AddSingleton<IOrderNotificationService>(_orderNotifications);
        });
    }
}
