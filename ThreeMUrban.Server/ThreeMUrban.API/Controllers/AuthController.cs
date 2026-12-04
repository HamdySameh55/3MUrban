using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using ThreeMUrban.Application.Auth;
using ThreeMUrban.Infrastructure.Auth;

namespace ThreeMUrban.API.Controllers;

/// <summary>
/// Authentication endpoints:
///   POST /api/auth/register   — public customer registration (always Customer role)
///   POST /api/auth/login      — login; sets HttpOnly JWT cookie and readable CSRF cookie
///   POST /api/auth/logout     — clears cookies
///   GET  /api/auth/me         — returns the current authenticated user (re-checks active status)
/// </summary>
[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private const string AuthCookieName  = "3murban_auth";
    private const string CsrfCookieName  = "3murban_csrf";

    private readonly IAuthService _authService;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly AccountStatusValidator _statusValidator;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        IAuthService authService,
        IJwtTokenService jwtTokenService,
        AccountStatusValidator statusValidator,
        ILogger<AuthController> logger)
    {
        _authService     = authService;
        _jwtTokenService = jwtTokenService;
        _statusValidator = statusValidator;
        _logger          = logger;
    }

    // ── POST /api/auth/register ───────────────────────────────────────────────

    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting("AuthByIp")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        // Server-side validation
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { code = "VALIDATION", message = "Name is required." });

        if (string.IsNullOrWhiteSpace(request.Email) || !request.Email.Contains('@'))
            return BadRequest(new { code = "VALIDATION", message = "A valid email is required." });

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8)
            return BadRequest(new { code = "VALIDATION", message = "Password must be at least 8 characters." });

        try
        {
            var result = await _authService.RegisterAsync(request, ct);
            SetAuthCookie(result);
            SetCsrfCookie();
            return Ok(ToUserPayload(result));
        }
        catch (AuthException ex) when (ex.Code == "EMAIL_IN_USE")
        {
            return Conflict(new { code = ex.Code, message = ex.Message });
        }
        catch (AuthException ex)
        {
            _logger.LogWarning("Register failed: {Code} — {Message}", ex.Code, ex.Message);
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    // ── POST /api/auth/login ─────────────────────────────────────────────────

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("AuthByIp")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        try
        {
            var result = await _authService.LoginAsync(request, ct);
            SetAuthCookie(result);
            SetCsrfCookie();
            return Ok(ToUserPayload(result));
        }
        catch (AuthException ex) when (ex.Code == "TOO_MANY_FAILED_ATTEMPTS")
        {
            return StatusCode(StatusCodes.Status429TooManyRequests, new { code = ex.Code, message = ex.Message });
        }
        catch (AuthException ex) when (ex.Code == "INVALID_CREDENTIALS")
        {
            // Constant-time rejection; never leak whether email exists
            return Unauthorized(new { code = "INVALID_CREDENTIALS", message = "Invalid email or password." });
        }
        catch (AuthException ex) when (ex.Code == "ACCOUNT_INACTIVE")
        {
            return Forbid();
        }
        catch (AuthException ex)
        {
            _logger.LogWarning("Login failed: {Code} — {Message}", ex.Code, ex.Message);
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    // ── POST /api/auth/logout ────────────────────────────────────────────────

    [HttpPost("logout")]
    [AllowAnonymous]
    public IActionResult Logout()
    {
        ClearAuthCookie();
        ClearCsrfCookie();
        return NoContent();
    }

    // ── GET /api/auth/me ─────────────────────────────────────────────────────

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier)
                     ?? User.FindFirstValue("sub");

        if (!int.TryParse(userIdStr, out var userId))
            return Unauthorized();

        // A3 / Decision 11: Re-validate active account status against the database
        var user = await _statusValidator.GetActiveUserAsync(userId, ct);
        if (user is null)
        {
            ClearAuthCookie();
            ClearCsrfCookie();
            return Forbid();
        }

        return Ok(new CurrentUserResponse(user.Id, user.Name, user.Email, user.Role.ToString()));
    }

    // ── Policy Probe Endpoints (A3 Verification) ──────────────────────────────

    [HttpGet("admin-probe")]
    [Authorize(Policy = "AdminOnly")]
    public IActionResult AdminProbe() => Ok(new { message = "Admin policy passed" });

    [HttpGet("customer-probe")]
    [Authorize(Policy = "CustomerOnly")]
    public IActionResult CustomerProbe() => Ok(new { message = "Customer policy passed" });

    [HttpGet("authenticated-probe")]
    [Authorize(Policy = "AuthenticatedOnly")]
    public IActionResult AuthenticatedProbe() => Ok(new { message = "Authenticated policy passed" });

    // ── Cookie Helpers ────────────────────────────────────────────────────────

    private void SetAuthCookie(AuthResult result)
    {
        var token = _jwtTokenService.CreateToken(result.Id, result.Email, result.Role);

        Response.Cookies.Append(AuthCookieName, token, new CookieOptions
        {
            HttpOnly    = true,
            Secure      = HttpContext.Request.IsHttps,
            SameSite    = SameSiteMode.Strict,
            MaxAge      = TimeSpan.FromMinutes(15),   // A1: 15-minute access token lifetime
            Path        = "/",
            IsEssential = true,
        });
    }

    private void SetCsrfCookie()
    {
        // A1: double-submit cookie, readable by JavaScript to put into the X-CSRF-Token header
        var csrfToken = Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32));

        Response.Cookies.Append(CsrfCookieName, csrfToken, new CookieOptions
        {
            HttpOnly    = false,
            Secure      = HttpContext.Request.IsHttps,
            SameSite    = SameSiteMode.Strict,
            MaxAge      = TimeSpan.FromMinutes(15),
            Path        = "/",
            IsEssential = true,
        });
    }

    private void ClearAuthCookie()
    {
        Response.Cookies.Delete(AuthCookieName, new CookieOptions
        {
            HttpOnly = true,
            Secure   = HttpContext.Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path     = "/",
        });
    }

    private void ClearCsrfCookie()
    {
        Response.Cookies.Delete(CsrfCookieName, new CookieOptions
        {
            HttpOnly = false,
            Secure   = HttpContext.Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path     = "/",
        });
    }

    private static object ToUserPayload(AuthResult r) => new
    {
        id    = r.Id,
        name  = r.Name,
        email = r.Email,
        role  = r.Role,
    };
}
