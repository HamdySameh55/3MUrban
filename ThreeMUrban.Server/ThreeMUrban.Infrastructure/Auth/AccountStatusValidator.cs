using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Auth;

/// <summary>
/// A3 / Decision A3: Validates that the user referenced by the JWT claim still exists and is active.
/// Evaluated against the database on authenticated requests (not relying solely on stale JWT claims).
/// </summary>
public sealed class AccountStatusValidator
{
    private readonly AppDbContext _db;
    private readonly ILogger<AccountStatusValidator> _logger;

    public AccountStatusValidator(AppDbContext db, ILogger<AccountStatusValidator> logger)
    {
        _db     = db;
        _logger = logger;
    }

    /// <summary>
    /// Returns the user record if the account exists and is Active; returns null if not found or Inactive.
    /// </summary>
    public async Task<User?> GetActiveUserAsync(int userId, CancellationToken ct = default)
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null)
        {
            _logger.LogWarning("AccountStatusValidator: userId {UserId} not found.", userId);
            return null;
        }

        if (user.Status != UserStatus.Active)
        {
            _logger.LogWarning("AccountStatusValidator: userId {UserId} is inactive.", userId);
            return null;
        }

        return user;
    }

    /// <returns>True if the account is active; false if inactive or not found.</returns>
    public async Task<bool> IsActiveAsync(int userId, CancellationToken ct = default)
    {
        var user = await GetActiveUserAsync(userId, ct);
        return user is not null;
    }
}
