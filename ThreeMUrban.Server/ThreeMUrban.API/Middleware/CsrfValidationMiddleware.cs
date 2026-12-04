using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace ThreeMUrban.API.Middleware;

/// <summary>
/// A1 / A7: Validates a double-submit CSRF token for all state-changing requests
/// made by authenticated users. Stateless — both the token cookie and the header
/// are set by the server and read by the client.
/// </summary>
public sealed class CsrfValidationMiddleware
{
    private const string CsrfCookieName = "3murban_csrf";
    private const string CsrfHeaderName = "X-CSRF-Token";

    private static readonly HashSet<string> _safeMethods =
        new(StringComparer.OrdinalIgnoreCase) { "GET", "HEAD", "OPTIONS", "TRACE" };

    private readonly RequestDelegate _next;
    private readonly ILogger<CsrfValidationMiddleware> _logger;

    public CsrfValidationMiddleware(RequestDelegate next, ILogger<CsrfValidationMiddleware> logger)
    {
        _next   = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var path = context.Request.Path;
        var isPublicAuthEndpoint = path.StartsWithSegments("/api/auth/register")
                                || path.StartsWithSegments("/api/auth/login");

        // Only validate for authenticated, state-changing requests (excluding public auth entrypoints)
        if (!_safeMethods.Contains(context.Request.Method)
            && !isPublicAuthEndpoint
            && context.User.Identity?.IsAuthenticated == true)
        {
            var cookieToken  = context.Request.Cookies[CsrfCookieName];
            var headerToken  = context.Request.Headers[CsrfHeaderName].FirstOrDefault();

            if (string.IsNullOrEmpty(cookieToken)
                || string.IsNullOrEmpty(headerToken)
                || !CryptographicEqual(cookieToken, headerToken))
            {
                _logger.LogWarning("CSRF validation failed for {Method} {Path}",
                    context.Request.Method, context.Request.Path);

                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                await context.Response.WriteAsJsonAsync(new
                {
                    code    = "CSRF_INVALID",
                    message = "CSRF token missing or invalid.",
                });
                return;
            }
        }

        await _next(context);
    }

    /// <summary>Constant-time string comparison to prevent timing attacks.</summary>
    private static bool CryptographicEqual(string a, string b)
    {
        if (a.Length != b.Length) return false;
        int diff = 0;
        for (int i = 0; i < a.Length; i++)
            diff |= a[i] ^ b[i];
        return diff == 0;
    }
}
