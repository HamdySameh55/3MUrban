namespace ThreeMUrban.Application.Auth;

/// <summary>Returned after a successful login or registration.</summary>
public sealed record AuthResult(
    int Id,
    string Name,
    string Email,
    string Role,
    string Status
);
