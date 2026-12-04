using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Tests.Infrastructure;

/// <summary>
/// SQL Server integration-test factory. Uses a DEDICATED test database
/// (default name "3MUrban_Test"). Refuses to run against any other database
/// to prevent accidental data loss.
/// </summary>
public class SqlServerTestWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _connectionString;

    public SqlServerTestWebApplicationFactory(string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException("SQL Server test connection string is required.");

        // Safety guard: only allow the dedicated test database.
        var builder = new Microsoft.Data.SqlClient.SqlConnectionStringBuilder(connectionString);
        if (!string.Equals(builder.InitialCatalog, "3MUrban_Test", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException(
                $"SQL Server tests may only target the dedicated test database '3MUrban_Test'. " +
                $"Configured database: '{builder.InitialCatalog}'.");

        _connectionString = connectionString;
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:DefaultConnection", _connectionString);
        builder.UseSetting("Jwt:Key", "TESTING_SECRET_KEY_32CHARS_MINIMUM_FOR_TESTS_ONLY");
        builder.UseSetting("Jwt:Issuer", "ThreeMUrban");
        builder.UseSetting("Jwt:Audience", "ThreeMUrban");
        builder.UseSetting("Cors:AllowedOrigins:0", "http://localhost:5173");
        builder.UseSetting("RateLimit:Auth:PermitLimit", "1000");
        builder.UseSetting("AdminBootstrap:Email", "bootstrap@test.com");
        builder.UseSetting("AdminBootstrap:Password", "Bootstrap1!Test");

        builder.ConfigureServices(services =>
        {
            // Remove existing DbContext registration
            var descriptors = services.Where(d =>
                d.ServiceType == typeof(DbContextOptions<AppDbContext>) ||
                d.ServiceType == typeof(DbContextOptions) ||
                d.ServiceType == typeof(AppDbContext)).ToList();
            foreach (var d in descriptors) services.Remove(d);

            services.AddDbContext<AppDbContext>(options =>
                options.UseSqlServer(_connectionString));
        });
    }
}