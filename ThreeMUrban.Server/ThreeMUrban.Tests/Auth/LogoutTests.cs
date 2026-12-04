using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>Integration tests for POST /api/auth/logout.</summary>
public sealed class LogoutTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public LogoutTests(TestWebApplicationFactory factory)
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
    public async Task Logout_WhenAuthenticatedWithCsrfHeader_Returns204AndClearsCookies()
    {
        var client = _factory.CreateClient();
        var reg = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "Logout User", email = "logout1@test.com", password = "Password1!" });
        reg.EnsureSuccessStatusCode();

        var csrfToken = ExtractCsrfToken(reg);
        Assert.NotNull(csrfToken);

        var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/logout");
        request.Headers.Add("X-CSRF-Token", csrfToken);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Verify Set-Cookie headers clear the auth and csrf cookies
        var setCookies = response.Headers.GetValues("Set-Cookie").ToList();
        Assert.Contains(setCookies, c => c.Contains("3murban_auth"));
        Assert.Contains(setCookies, c => c.Contains("3murban_csrf"));
    }

    [Fact]
    public async Task Logout_WhenUnauthenticated_Returns204()
    {
        var client = _factory.CreateClient();
        var response = await client.PostAsync("/api/auth/logout", null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }
}
