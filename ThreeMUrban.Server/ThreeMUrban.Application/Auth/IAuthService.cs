namespace ThreeMUrban.Application.Auth;

/// <summary>Application-layer contract for authentication operations.</summary>
public interface IAuthService
{
    /// <summary>Registers a new customer account.</summary>
    Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct = default);

    /// <summary>Validates credentials and returns an auth result on success.</summary>
    Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct = default);
}
