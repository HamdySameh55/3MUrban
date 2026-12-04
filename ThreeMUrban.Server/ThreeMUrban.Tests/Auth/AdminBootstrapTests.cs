using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Auth;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Auth;
using ThreeMUrban.Infrastructure.Data;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>Unit tests for AdminBootstrapService.</summary>
public sealed class AdminBootstrapTests
{
    private static AppDbContext CreateDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"AdminBootstrap_{Guid.NewGuid():N}")
            .Options;
        var db = new AppDbContext(options);
        db.Database.EnsureCreated();
        return db;
    }

    private static IConfiguration BuildConfig(string? email, string? password, string? name = null)
    {
        var dict = new Dictionary<string, string?>();
        if (email    is not null) dict["AdminBootstrap:Email"]    = email;
        if (password is not null) dict["AdminBootstrap:Password"] = password;
        if (name     is not null) dict["AdminBootstrap:Name"]     = name;
        return new ConfigurationBuilder().AddInMemoryCollection(dict).Build();
    }

    private static AdminBootstrapService CreateService(AppDbContext db, IConfiguration config)
    {
        var logger = LoggerFactory.Create(b => b.AddConsole()).CreateLogger<AdminBootstrapService>();
        return new AdminBootstrapService(db, config, logger);
    }

    [Fact]
    public async Task Bootstrap_CreatesAdmin_WhenNoAdminExists()
    {
        using var db = CreateDb();
        var config  = BuildConfig("admin@test.com", "Admin1!Pass");
        var service = CreateService(db, config);

        await service.RunAsync();

        var admin = db.Users.FirstOrDefault(u => u.Email == "admin@test.com");
        Assert.NotNull(admin);
        Assert.Equal(UserRole.Admin, admin!.Role);
    }

    [Fact]
    public async Task Bootstrap_HashesPassword_NeverStorePlaintext()
    {
        using var db = CreateDb();
        var config  = BuildConfig("hash@test.com", "Admin1!Pass");
        var service = CreateService(db, config);

        await service.RunAsync();

        var admin = db.Users.First(u => u.Email == "hash@test.com");
        Assert.NotEqual("Admin1!Pass", admin.PasswordHash);
        Assert.False(string.IsNullOrEmpty(admin.PasswordHash));
    }

    [Fact]
    public async Task Bootstrap_IsIdempotent_SecondRunSkips()
    {
        using var db = CreateDb();
        var config  = BuildConfig("idempotent@test.com", "Admin1!Pass");
        var service = CreateService(db, config);

        await service.RunAsync();
        await service.RunAsync();  // second run

        var count = db.Users.Count(u => u.Email == "idempotent@test.com");
        Assert.Equal(1, count);
    }

    [Fact]
    public async Task Bootstrap_MissingCredentials_SkipsCreation()
    {
        using var db = CreateDb();
        var config  = BuildConfig(null, null);  // no credentials
        var service = CreateService(db, config);

        await service.RunAsync();

        var count = db.Users.Count(u => u.Role == UserRole.Admin);
        Assert.Equal(0, count);
    }

    [Fact]
    public async Task Bootstrap_AdminAlreadyExists_SkipsCreation()
    {
        using var db = CreateDb();

        // Pre-create an admin
        await new AdminBootstrapService(
            db,
            BuildConfig("existing@test.com", "Admin1!Pass"),
            LoggerFactory.Create(b => b.AddConsole()).CreateLogger<AdminBootstrapService>()
        ).RunAsync();

        // Now try bootstrap again with different credentials
        var config  = BuildConfig("second@test.com", "Admin1!Pass");
        var service = CreateService(db, config);
        await service.RunAsync();

        var count = db.Users.Count(u => u.Role == UserRole.Admin);
        Assert.Equal(1, count);  // Still only one Admin
    }

    [Fact]
    public async Task Bootstrap_DefaultsNameToAdmin_WhenNotProvided()
    {
        using var db = CreateDb();
        var config  = BuildConfig("nametest@test.com", "Admin1!Pass");
        var service = CreateService(db, config);

        await service.RunAsync();

        var admin = db.Users.First(u => u.Email == "nametest@test.com");
        Assert.Equal("Admin", admin.Name);
    }

    [Fact]
    public async Task Bootstrap_UsesProvidedName()
    {
        using var db = CreateDb();
        var config  = BuildConfig("namedadmin@test.com", "Admin1!Pass", "Chief Admin");
        var service = CreateService(db, config);

        await service.RunAsync();

        var admin = db.Users.First(u => u.Email == "namedadmin@test.com");
        Assert.Equal("Chief Admin", admin.Name);
    }

    [Theory]
    [InlineData("Short1!")]          // < 8 chars
    [InlineData("lowercase1!")]       // missing uppercase
    [InlineData("UPPERCASE1!")]       // missing lowercase
    [InlineData("NoDigitsHere!")]     // missing digit
    [InlineData("NoSpecialChar123")]  // missing special character
    [InlineData("   ")]               // whitespace only
    [InlineData("")]                  // empty
    public async Task Bootstrap_PasswordFailingComplexity_RejectsAndSkipsCreation(string weakPassword)
    {
        using var db = CreateDb();
        var config  = BuildConfig("weakadmin@test.com", weakPassword);
        var service = CreateService(db, config);

        await service.RunAsync();

        var count = db.Users.Count(u => u.Role == UserRole.Admin);
        Assert.Equal(0, count);
    }
}
