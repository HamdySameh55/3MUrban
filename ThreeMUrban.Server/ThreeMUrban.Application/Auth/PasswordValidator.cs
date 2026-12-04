namespace ThreeMUrban.Application.Auth;

/// <summary>
/// Enforces password requirements documented in AuthenticationDecisions.md Section 4:
/// - Minimum length: 8 characters.
/// - Required complexity: at least one uppercase letter, one lowercase letter, one digit, and one special character.
/// - Reject null, empty, or whitespace-only passwords.
/// </summary>
public static class PasswordValidator
{
    public static bool IsValid(string? password)
    {
        if (string.IsNullOrWhiteSpace(password))
            return false;

        if (password.Length < 8)
            return false;

        bool hasUpper = false;
        bool hasLower = false;
        bool hasDigit = false;
        bool hasSpecial = false;

        foreach (var ch in password)
        {
            if (char.IsUpper(ch)) hasUpper = true;
            else if (char.IsLower(ch)) hasLower = true;
            else if (char.IsDigit(ch)) hasDigit = true;
            else if (!char.IsLetterOrDigit(ch)) hasSpecial = true;
        }

        return hasUpper && hasLower && hasDigit && hasSpecial;
    }
}
