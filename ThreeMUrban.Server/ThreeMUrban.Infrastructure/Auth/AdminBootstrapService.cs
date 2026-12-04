using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using ThreeMUrban.Application.Auth;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Auth;

/// <summary>
/// Idempotent first-admin bootstrap (B8, A2).
/// Runs at startup; skips silently if any Admin already exists.
/// Never logs or stores plaintext credentials.
/// </summary>
public sealed class AdminBootstrapService : IAdminBootstrapService
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AdminBootstrapService> _logger;
    private readonly PasswordHasher<User> _hasher = new();

    public AdminBootstrapService(
        AppDbContext db,
        IConfiguration configuration,
        ILogger<AdminBootstrapService> logger)
    {
        _db            = db;
        _configuration = configuration;
        _logger        = logger;
    }

    public async Task RunAsync(CancellationToken ct = default)
    {
        // Idempotency: skip if any Admin already exists (any status)
        var adminExists = await _db.Users.AnyAsync(u => u.Role == UserRole.Admin, ct);
        if (adminExists)
        {
            _logger.LogInformation("AdminBootstrap: Admin account already exists — skipping bootstrap.");
            return;
        }

        var email    = _configuration["AdminBootstrap:Email"]?.Trim();
        var password = _configuration["AdminBootstrap:Password"]?.Trim();
        var name     = _configuration["AdminBootstrap:Name"]?.Trim() ?? "Admin";

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            _logger.LogError(
                "AdminBootstrap: Bootstrap credentials missing. " +
                "Set AdminBootstrap:Email and AdminBootstrap:Password via environment variables or user secrets. " +
                "Admin creation skipped.");
            return;
        }

        if (!PasswordValidator.IsValid(password))
        {
            _logger.LogError(
                "AdminBootstrap: Bootstrap password does not meet complexity requirements (minimum 8 characters, at least one uppercase letter, one lowercase letter, one digit, and one special character). Admin creation skipped.");
            return;
        }

        // Check email uniqueness before inserting
        var emailExists = await _db.Users.AnyAsync(u => u.Email == email.ToLowerInvariant(), ct);
        if (emailExists)
        {
            _logger.LogWarning(
                "AdminBootstrap: Bootstrap email already exists in Users table (non-Admin). Skipping.");
            return;
        }

        var admin = new User
        {
            Name      = name,
            Email     = email.ToLowerInvariant(),
            Role      = UserRole.Admin,
            Status    = UserStatus.Active,
            CreatedAt = DateTime.UtcNow,
        };
        admin.PasswordHash = _hasher.HashPassword(admin, password);

        _db.Users.Add(admin);

        try
        {
            await _db.SaveChangesAsync(ct);
            _logger.LogInformation("AdminBootstrap: Initial Admin account created successfully.");
        }
        catch (DbUpdateException ex) when (ex.InnerException?.Message.Contains("UQ_Users_Email") == true)
        {
            // Race condition: another instance already created the Admin — treat as success
            _logger.LogInformation(
                "AdminBootstrap: Admin account already exists (duplicate key) — bootstrap skipped.");
        }
        finally
        {
            // Clear the password from memory — do not let GC hold it
            password = null;
        }
    }
}
