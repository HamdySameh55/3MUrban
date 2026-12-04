using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>Integration tests for GET /api/auth/me, policy enforcement, and account status validation.</summary>
public sealed class MeAndPoliciesTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public MeAndPoliciesTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private async Task RegisterAndLoginAsync(HttpClient client, string email, string password)
    {
        await client.PostAsJsonAsync("/api/auth/register", new { name = "User", email, password });
        await client.PostAsJsonAsync("/api/auth/login",    new { email, password });
    }

    [Fact]
    public async Task Me_WhenAuthenticated_Returns200WithUserData()
    {
        var client = _factory.CreateClient();
        await RegisterAndLoginAsync(client, "meuser@test.com", "Password1!");

        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<Dictionary<string, object>>();
        Assert.Equal("meuser@test.com", body!["email"].ToString());
        Assert.Equal("Customer", body["role"].ToString());
    }

    [Fact]
    public async Task Me_WhenUnauthenticated_Returns401()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_DoesNotExposePasswordHash()
    {
        var client = _factory.CreateClient();
        await RegisterAndLoginAsync(client, "meclean@test.com", "Password1!");

        var response = await client.GetAsync("/api/auth/me");
        var body = await response.Content.ReadFromJsonAsync<Dictionary<string, object>>();

        Assert.False(body!.ContainsKey("passwordHash"), "passwordHash must not be in /me response");
        Assert.False(body.ContainsKey("password"),      "password must not be in /me response");
    }

    [Fact]
    public async Task Me_WhenAccountBecomesInactive_Returns403Forbidden()
    {
        var client = _factory.CreateClient();
        await RegisterAndLoginAsync(client, "deactivated@test.com", "Password1!");

        // Deactivate user directly in the database
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = await db.Users.FirstAsync(u => u.Email == "deactivated@test.com");
            user.Status = UserStatus.Inactive;
            await db.SaveChangesAsync();
        }

        // Subsequent authenticated request must be rejected (server-side check, not stale JWT)
        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Policy_CustomerCanAccessCustomerProbe_Returns200()
    {
        var client = _factory.CreateClient();
        await RegisterAndLoginAsync(client, "custprobe@test.com", "Password1!");

        var response = await client.GetAsync("/api/auth/customer-probe");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Policy_CustomerCannotAccessAdminProbe_Returns403()
    {
        var client = _factory.CreateClient();
        await RegisterAndLoginAsync(client, "custnoadmin@test.com", "Password1!");

        var response = await client.GetAsync("/api/auth/admin-probe");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Policy_AdminCanAccessAdminProbe_Returns200()
    {
        var client = _factory.CreateClient();

        // Login as the bootstrap admin created at startup
        var loginRes = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "bootstrap@test.com", password = "Bootstrap1!Test" });
        loginRes.EnsureSuccessStatusCode();

        var response = await client.GetAsync("/api/auth/admin-probe");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Policy_AdminCannotAccessCustomerProbe_Returns403()
    {
        var client = _factory.CreateClient();

        // Login as the bootstrap admin
        var loginRes = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "bootstrap@test.com", password = "Bootstrap1!Test" });
        loginRes.EnsureSuccessStatusCode();

        var response = await client.GetAsync("/api/auth/customer-probe");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Policy_UnauthenticatedCannotAccessProbes_Returns401()
    {
        var client = _factory.CreateClient();

        var r1 = await client.GetAsync("/api/auth/admin-probe");
        var r2 = await client.GetAsync("/api/auth/customer-probe");
        var r3 = await client.GetAsync("/api/auth/authenticated-probe");

        Assert.Equal(HttpStatusCode.Unauthorized, r1.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, r2.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, r3.StatusCode);
    }

    [Fact]
    public async Task Me_WhenTokenIsExpired_Returns401Unauthorized()
    {
        var client = _factory.CreateClient();

        // Generate an expired JWT signed with the test key
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("TESTING_SECRET_KEY_32CHARS_MINIMUM_FOR_TESTS_ONLY"));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, "1"),
            new Claim(JwtRegisteredClaimNames.Email, "expireduser@test.com"),
            new Claim(ClaimTypes.Role, "Customer"),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var expiredJwt = new JwtSecurityToken(
            issuer: "ThreeMUrban",
            audience: "ThreeMUrban",
            claims: claims,
            notBefore: DateTime.UtcNow.AddMinutes(-30),
            expires: DateTime.UtcNow.AddMinutes(-5),
            signingCredentials: credentials);

        var tokenString = new JwtSecurityTokenHandler().WriteToken(expiredJwt);

        var request = new HttpRequestMessage(HttpMethod.Get, "/api/auth/me");
        request.Headers.Add("Cookie", $"3murban_auth={tokenString}");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
