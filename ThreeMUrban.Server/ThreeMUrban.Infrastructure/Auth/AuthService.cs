using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Auth;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Auth;

/// <summary>
/// Implements customer registration and login (A2: PasswordHasher, A3: role enforcement, A5/A6: failed login tracking).
/// </summary>
public sealed class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IFailedLoginTracker _failedLoginTracker;
    private readonly PasswordHasher<User> _hasher = new();

    public AuthService(AppDbContext db, IFailedLoginTracker failedLoginTracker)
    {
        _db                 = db;
        _failedLoginTracker = failedLoginTracker;
    }

    // ── Registration ─────────────────────────────────────────────────────────

    public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        // Application-layer password validation (defense-in-depth per AuthenticationDecisions.md Section 4)
        if (!PasswordValidator.IsValid(request.Password))
            throw new AuthException("VALIDATION", "Password does not meet complexity requirements.");

        // Email uniqueness check (UQ_Users_Email also enforces this at DB level)
        var exists = await _db.Users.AnyAsync(u => u.Email == email, ct);
        if (exists)
            throw new AuthException("EMAIL_IN_USE", "An account with this email already exists.");

        var user = new User
        {
            Name         = request.Name.Trim(),
            Email        = email,
            Role         = UserRole.Customer,   // A3: server-side enforcement, always Customer
            Status       = UserStatus.Active,
            CreatedAt    = DateTime.UtcNow,
        };
        user.PasswordHash = _hasher.HashPassword(user, request.Password); // A2

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        return ToResult(user);
    }

    // ── Login ─────────────────────────────────────────────────────────────────

    public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        // A5/A6: Account-level rate limiting / brute-force protection
        if (_failedLoginTracker.IsLockedOut(email))
            throw new AuthException("TOO_MANY_FAILED_ATTEMPTS", "Too many failed login attempts. Please try again later.");

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null)
        {
            // Constant-time rejection to prevent timing attacks / user enumeration
            _ = _hasher.HashPassword(new User(), request.Password);
            _failedLoginTracker.RecordFailedAttempt(email);
            throw new AuthException("INVALID_CREDENTIALS", "Invalid email or password.");
        }

        var result = _hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (result == PasswordVerificationResult.Failed)
        {
            _failedLoginTracker.RecordFailedAttempt(email);
            throw new AuthException("INVALID_CREDENTIALS", "Invalid email or password.");
        }

        // A3: validate account status on every authenticated request
        if (user.Status == UserStatus.Inactive)
            throw new AuthException("ACCOUNT_INACTIVE", "Your account has been deactivated.");

        // Successful authentication: reset failed attempts counter
        _failedLoginTracker.ResetAttempts(email);

        // Update last login
        user.LastLoginAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return ToResult(user);
    }

    private static AuthResult ToResult(User u) =>
        new(u.Id, u.Name, u.Email, u.Role.ToString(), u.Status.ToString().ToLowerInvariant());
}
