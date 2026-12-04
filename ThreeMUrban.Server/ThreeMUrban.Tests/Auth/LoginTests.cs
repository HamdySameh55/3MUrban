using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.Configuration;
using ThreeMUrban.Infrastructure.Auth;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>Integration tests for POST /api/auth/login.</summary>
public sealed class LoginTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public LoginTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private async Task RegisterUserAsync(HttpClient client, string email, string password, string name = "Test User")
    {
        var payload = new { name, email, password };
        var r = await client.PostAsJsonAsync("/api/auth/register", payload);
        r.EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task Login_ValidCredentials_Returns200()
    {
        var client = _factory.CreateClient();
        await RegisterUserAsync(client, "loginok@test.com", "Password1!");

        var payload = new { email = "loginok@test.com", password = "Password1!" };
        var response = await client.PostAsJsonAsync("/api/auth/login", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<Dictionary<string, object>>();
        Assert.Equal("loginok@test.com", body!["email"].ToString());
    }

    [Fact]
    public async Task Login_SetsHttpOnlyAuthCookie()
    {
        var client = _factory.CreateClient();
        await RegisterUserAsync(client, "logincookie@test.com", "Password1!");

        var payload = new { email = "logincookie@test.com", password = "Password1!" };
        var response = await client.PostAsJsonAsync("/api/auth/login", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var setCookieHeaders = response.Headers.GetValues("Set-Cookie").ToList();
        var authCookie = setCookieHeaders.FirstOrDefault(c => c.Contains("3murban_auth"));
        Assert.NotNull(authCookie);
        Assert.Contains("HttpOnly", authCookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("SameSite=Strict", authCookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Login_SetsCsrfCookie_ReadableByJavaScript()
    {
        var client = _factory.CreateClient();
        await RegisterUserAsync(client, "logincsrf@test.com", "Password1!");

        var payload = new { email = "logincsrf@test.com", password = "Password1!" };
        var response = await client.PostAsJsonAsync("/api/auth/login", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var setCookieHeaders = response.Headers.GetValues("Set-Cookie").ToList();
        var csrfCookie = setCookieHeaders.FirstOrDefault(c => c.Contains("3murban_csrf"));
        Assert.NotNull(csrfCookie);
        Assert.DoesNotContain("HttpOnly", csrfCookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Login_WrongPassword_Returns401()
    {
        var client = _factory.CreateClient();
        await RegisterUserAsync(client, "wrongpw@test.com", "Password1!");

        var payload = new { email = "wrongpw@test.com", password = "WrongPassword!" };
        var response = await client.PostAsJsonAsync("/api/auth/login", payload);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_UnknownEmail_Returns401()
    {
        var client = _factory.CreateClient();
        var payload = new { email = "nobody@test.com", password = "Password1!" };
        var response = await client.PostAsJsonAsync("/api/auth/login", payload);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_WrongEmail_SameResponseCode_NoUserEnumeration()
    {
        var client = _factory.CreateClient();
        await RegisterUserAsync(client, "enum@test.com", "Password1!");

        var r1 = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "enum@test.com",    password = "Wrong!" });
        var r2 = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "noemail@test.com", password = "Wrong!" });

        // Both must return 401
        Assert.Equal(HttpStatusCode.Unauthorized, r1.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, r2.StatusCode);
    }

    [Fact]
    public async Task Login_ResponseDoesNotExposeSensitiveFields()
    {
        var client = _factory.CreateClient();
        await RegisterUserAsync(client, "nodump@test.com", "Password1!");

        var response = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "nodump@test.com", password = "Password1!" });
        var body = await response.Content.ReadFromJsonAsync<Dictionary<string, object>>();

        Assert.False(body!.ContainsKey("password"),     "password must not be in response");
        Assert.False(body.ContainsKey("passwordHash"),  "passwordHash must not be in response");
    }

    [Fact]
    public async Task Login_RepeatedFailedAttempts_TriggersRateLimit429()
    {
        var client = _factory.CreateClient();
        await RegisterUserAsync(client, "brute@test.com", "Password1!");

        // Default limit is 5 failed attempts per email
        for (int i = 0; i < 5; i++)
        {
            var res = await client.PostAsJsonAsync("/api/auth/login",
                new { email = "brute@test.com", password = "WrongPassword!" });
            Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
        }

        // 6th attempt should be blocked by email failed-login rate limit with 429
        var blockedResponse = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "brute@test.com", password = "WrongPassword!" });

        Assert.Equal(HttpStatusCode.TooManyRequests, blockedResponse.StatusCode);
    }

    [Fact]
    public async Task Login_FailedAttemptsWithVaryingCaseAndWhitespace_ShareLockoutCounter()
    {
        var client = _factory.CreateClient();
        await RegisterUserAsync(client, "sharedcounter@test.com", "Password1!");

        // 5 variations of email with different casing and whitespace
        var emailVariations = new[]
        {
            "sharedcounter@test.com",
            "SHAREDCOUNTER@TEST.COM",
            " sharedcounter@test.com ",
            "SharedCounter@Test.com",
            "  SHAREDCOUNTER@TEST.COM  "
        };

        foreach (var emailVar in emailVariations)
        {
            var res = await client.PostAsJsonAsync("/api/auth/login",
                new { email = emailVar, password = "WrongPassword!" });
            Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
        }

        // 6th attempt should be blocked by failed-login rate limit with 429
        var blockedResponse = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "sharedcounter@test.com", password = "WrongPassword!" });

        Assert.Equal(HttpStatusCode.TooManyRequests, blockedResponse.StatusCode);
    }

    [Fact]
    public void FailedLoginTracker_NormalizesEmail_AcrossCaseAndWhitespace()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["RateLimit:FailedLogin:MaxAttempts"] = "5",
            ["RateLimit:FailedLogin:WindowMinutes"] = "15"
        }).Build();

        var tracker = new InMemoryFailedLoginTracker(config);

        tracker.RecordFailedAttempt("norm@test.com");
        tracker.RecordFailedAttempt("NORM@TEST.COM");
        tracker.RecordFailedAttempt(" norm@test.com ");
        tracker.RecordFailedAttempt("Norm@Test.com");
        Assert.False(tracker.IsLockedOut("norm@test.com"));

        tracker.RecordFailedAttempt("  NORM@TEST.COM  ");
        // Now reached 5 attempts
        Assert.True(tracker.IsLockedOut("norm@test.com"));
        Assert.True(tracker.IsLockedOut("NORM@TEST.COM"));
        Assert.True(tracker.IsLockedOut("  norm@test.com  "));

        tracker.ResetAttempts(" NORM@TEST.COM ");
        Assert.False(tracker.IsLockedOut("norm@test.com"));
    }
}
