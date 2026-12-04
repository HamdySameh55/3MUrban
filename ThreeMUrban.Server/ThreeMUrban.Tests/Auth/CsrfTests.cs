using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>Tests for the CSRF validation middleware (A1, A7).</summary>
public sealed class CsrfTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public CsrfTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private static string? ExtractCsrfToken(HttpResponseMessage response)
    {
        if (!response.Headers.TryGetValues("Set-Cookie", out var cookies))
            return null;

        foreach (var cookie in cookies)
        {
            var match = Regex.Match(cookie, @"3murban_csrf=([^;]+)");
            if (match.Success)
                return Uri.UnescapeDataString(match.Groups[1].Value);
        }
        return null;
    }

    [Fact]
    public async Task AuthenticatedMutatingRequest_WithoutCsrfHeader_Returns403Forbidden()
    {
        var client = _factory.CreateClient();

        // Register to become authenticated
        var reg = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "CSRF Test", email = "csrftest1@test.com", password = "Password1!" });
        reg.EnsureSuccessStatusCode();

        // Send mutating POST without X-CSRF-Token header
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/logout");
        // No header added!

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<Dictionary<string, object>>();
        Assert.Equal("CSRF_INVALID", body!["code"].ToString());
    }

    [Fact]
    public async Task AuthenticatedMutatingRequest_WithMismatchedCsrfHeader_Returns403Forbidden()
    {
        var client = _factory.CreateClient();

        var reg = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "CSRF Test", email = "csrftest2@test.com", password = "Password1!" });
        reg.EnsureSuccessStatusCode();

        // Send mutating POST with WRONG X-CSRF-Token
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/logout");
        request.Headers.Add("X-CSRF-Token", "invalid-fake-token-value-does-not-match");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AuthenticatedMutatingRequest_WithMatchingCsrfHeader_Succeeds()
    {
        var client = _factory.CreateClient();

        var reg = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "CSRF Test", email = "csrftest3@test.com", password = "Password1!" });
        reg.EnsureSuccessStatusCode();

        var csrfToken = ExtractCsrfToken(reg);
        Assert.NotNull(csrfToken);

        // Send mutating POST with matching X-CSRF-Token
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/logout");
        request.Headers.Add("X-CSRF-Token", csrfToken);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task UnauthenticatedMutatingRequest_DoesNotRequireCsrf()
    {
        var client = _factory.CreateClient();

        // Unauthenticated call to public logout
        var response = await client.PostAsync("/api/auth/logout", null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }
}
