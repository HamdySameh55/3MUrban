namespace ThreeMUrban.Application.Auth;

/// <summary>
/// Contract for tracking failed login attempts per account/email (A5, A6).
/// Protects against repeated password guessing without locking out the database account.
/// </summary>
public interface IFailedLoginTracker
{
    /// <summary>Checks whether the given email has exceeded the allowed failed attempts.</summary>
    bool IsLockedOut(string email);

    /// <summary>Records a failed login attempt for the email.</summary>
    void RecordFailedAttempt(string email);

    /// <summary>Resets the failed attempts counter upon successful login.</summary>
    void ResetAttempts(string email);
}
