using System.Collections.Concurrent;
using Microsoft.Extensions.Configuration;
using ThreeMUrban.Application.Auth;

namespace ThreeMUrban.Infrastructure.Auth;

/// <summary>
/// In-memory tracker for consecutive failed login attempts per email (A5, A6).
/// Avoids DB lockout columns while protecting against credential brute-forcing.
/// </summary>
public sealed class InMemoryFailedLoginTracker : IFailedLoginTracker
{
    private sealed record AttemptRecord(int Count, DateTime WindowStart);

    private readonly ConcurrentDictionary<string, AttemptRecord> _attempts = new(StringComparer.OrdinalIgnoreCase);
    private readonly int _maxAttempts;
    private readonly TimeSpan _window;

    public InMemoryFailedLoginTracker(IConfiguration configuration)
    {
        _maxAttempts = int.TryParse(configuration["RateLimit:FailedLogin:MaxAttempts"], out var max) ? max : 5;
        var minutes  = int.TryParse(configuration["RateLimit:FailedLogin:WindowMinutes"], out var win) ? win : 15;
        _window      = TimeSpan.FromMinutes(minutes);
    }

    public bool IsLockedOut(string email)
    {
        if (string.IsNullOrWhiteSpace(email)) return false;

        var key = NormalizeKey(email);
        if (_attempts.TryGetValue(key, out var record))
        {
            if (DateTime.UtcNow - record.WindowStart > _window)
            {
                _attempts.TryRemove(key, out _);
                return false;
            }

            return record.Count >= _maxAttempts;
        }

        return false;
    }

    public void RecordFailedAttempt(string email)
    {
        if (string.IsNullOrWhiteSpace(email)) return;

        var key = NormalizeKey(email);
        _attempts.AddOrUpdate(
            key,
            _ => new AttemptRecord(1, DateTime.UtcNow),
            (_, existing) =>
            {
                if (DateTime.UtcNow - existing.WindowStart > _window)
                    return new AttemptRecord(1, DateTime.UtcNow);

                return existing with { Count = existing.Count + 1 };
            });
    }

    public void ResetAttempts(string email)
    {
        if (!string.IsNullOrWhiteSpace(email))
            _attempts.TryRemove(NormalizeKey(email), out _);
    }

    private static string NormalizeKey(string email) => email.Trim().ToLowerInvariant();
}
