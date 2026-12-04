namespace ThreeMUrban.Infrastructure.Auth;

/// <summary>
/// Domain-level authentication exception, translated to HTTP status codes in the controller.
/// </summary>
public sealed class AuthException : Exception
{
    public string Code { get; }

    public AuthException(string code, string message) : base(message)
    {
        Code = code;
    }
}
