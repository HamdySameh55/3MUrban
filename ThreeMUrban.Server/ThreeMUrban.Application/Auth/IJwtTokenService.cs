namespace ThreeMUrban.Application.Auth;

/// <summary>Contract for creating and reading JWT access tokens.</summary>
public interface IJwtTokenService
{
    /// <summary>Creates a signed JWT for the given user claims.</summary>
    string CreateToken(int userId, string email, string role);

    /// <summary>Returns the user-id claim from a valid token, or null.</summary>
    int? ValidateToken(string token);
}
