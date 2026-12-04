using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Authentication.JwtBearer;

namespace ThreeMUrban.API.Middleware;

/// <summary>
/// Reads the JWT from the HttpOnly auth cookie (not the Authorization header)
/// and writes it as a Bearer token so ASP.NET Core JwtBearer middleware can process it.
/// </summary>
public sealed class CookieTokenReaderMiddleware
{
    private const string AuthCookieName = "3murban_auth";
    private readonly RequestDelegate _next;

    public CookieTokenReaderMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        if (context.Request.Cookies.TryGetValue(AuthCookieName, out var token)
            && !string.IsNullOrEmpty(token)
            && !context.Request.Headers.ContainsKey("Authorization"))
        {
            context.Request.Headers.Append("Authorization", $"Bearer {token}");
        }

        await _next(context);
    }
}
