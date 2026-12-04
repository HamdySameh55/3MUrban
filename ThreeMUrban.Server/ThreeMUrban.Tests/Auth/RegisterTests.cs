using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using ThreeMUrban.Infrastructure.Data;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>Integration tests for POST /api/auth/register.</summary>
public sealed class RegisterTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly HttpClient _client;

    public RegisterTests(TestWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Register_ValidPayload_Returns200WithUserData()
    {
        var payload = new { name = "Test User", email = "newuser@test.com", password = "Password1!" };

        var response = await _client.PostAsJsonAsync("/api/auth/register", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<Dictionary<string, object>>();
        Assert.NotNull(body);
        Assert.Equal("newuser@test.com", body!["email"].ToString());
        Assert.Equal("Customer", body["role"].ToString());
        Assert.False(body.ContainsKey("password"), "Response must not expose the password.");
    }

    [Fact]
    public async Task Register_SetsHttpOnlyAuthCookie()
    {
        var payload = new { name = "Cookie User", email = "cookieuser@test.com", password = "Password1!" };

        var response = await _client.PostAsJsonAsync("/api/auth/register", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var setCookieHeaders = response.Headers.GetValues("Set-Cookie").ToList();
        var authCookie = setCookieHeaders.FirstOrDefault(c => c.Contains("3murban_auth"));
        Assert.NotNull(authCookie);
        Assert.Contains("HttpOnly", authCookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Register_SetsCsrfCookie_NotHttpOnly()
    {
        var payload = new { name = "CSRF User", email = "csrfuser@test.com", password = "Password1!" };

        var response = await _client.PostAsJsonAsync("/api/auth/register", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var setCookieHeaders = response.Headers.GetValues("Set-Cookie").ToList();
        var csrfCookie = setCookieHeaders.FirstOrDefault(c => c.Contains("3murban_csrf"));
        Assert.NotNull(csrfCookie);
        // CSRF cookie must NOT be HttpOnly so the SPA can read it
        Assert.DoesNotContain("HttpOnly", csrfCookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Register_AlwaysAssignsCustomerRole()
    {
        // Even if someone smuggles a "role" field, the server must always return Customer
        var payload = new { name = "Admin Attempt", email = "adminattempt@test.com", password = "Password1!", role = "Admin" };

        var response = await _client.PostAsJsonAsync("/api/auth/register", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<Dictionary<string, object>>();
        Assert.Equal("Customer", body!["role"].ToString());
    }

    [Fact]
    public async Task Register_DuplicateEmail_Returns409()
    {
        var payload = new { name = "Dupe User", email = "dupe@test.com", password = "Password1!" };
        await _client.PostAsJsonAsync("/api/auth/register", payload);

        var response = await _client.PostAsJsonAsync("/api/auth/register", payload);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Register_ShortPassword_Returns400()
    {
        var payload = new { name = "Short", email = "short@test.com", password = "abc" };

        var response = await _client.PostAsJsonAsync("/api/auth/register", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_MissingName_Returns400()
    {
        var payload = new { name = "", email = "noname@test.com", password = "Password1!" };

        var response = await _client.PostAsJsonAsync("/api/auth/register", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
