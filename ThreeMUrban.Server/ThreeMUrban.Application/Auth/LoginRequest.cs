namespace ThreeMUrban.Application.Auth;

/// <summary>Request payload for POST /api/auth/login.</summary>
public sealed class LoginRequest
{
    public string Email { get; init; } = string.Empty;
    public string Password { get; init; } = string.Empty;
}
