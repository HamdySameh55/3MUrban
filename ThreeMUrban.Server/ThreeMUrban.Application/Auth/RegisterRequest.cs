namespace ThreeMUrban.Application.Auth;

/// <summary>Request payload for POST /api/auth/register.</summary>
public sealed class RegisterRequest
{
    public string Name { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string Password { get; init; } = string.Empty;
}
