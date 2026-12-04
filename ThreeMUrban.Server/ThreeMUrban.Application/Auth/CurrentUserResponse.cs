namespace ThreeMUrban.Application.Auth;

/// <summary>Response payload for GET /api/auth/me.</summary>
public sealed record CurrentUserResponse(
    int Id,
    string Name,
    string Email,
    string Role
);
