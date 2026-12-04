using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>
/// Tests for rate limiting on auth endpoints (A5).
/// Uses a custom WebApplicationFactory with a very low limit (2 requests per window).
/// </summary>
public sealed class RateLimitTests
{
    private sealed class LowRateLimitFactory : TestWebApplicationFactory
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseSetting("RateLimit:Auth:PermitLimit", "2");       // Allow only 2 requests
            builder.UseSetting("RateLimit:Auth:WindowMinutes", "1");
            builder.UseSetting("AdminBootstrap:Email", "bootstrap_rl@test.com");
            builder.UseSetting("AdminBootstrap:Password", "Bootstrap1!Test");
        }
    }

    [Fact]
    public async Task AuthEndpoints_WhenRateLimitExceeded_Returns429TooManyRequests()
    {
        using var factory = new LowRateLimitFactory();
        var client = factory.CreateClient();

        // 1st request - within limit
        var r1 = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "test1@test.com", password = "Password1!" });

        // 2nd request - within limit
        var r2 = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "test2@test.com", password = "Password1!" });

        // 3rd request - should exceed limit and receive 429
        var r3 = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "test3@test.com", password = "Password1!" });

        Assert.Equal(HttpStatusCode.TooManyRequests, r3.StatusCode);

        var body = await r3.Content.ReadFromJsonAsync<Dictionary<string, object>>();
        Assert.NotNull(body);
        Assert.Equal("RATE_LIMIT_EXCEEDED", body!["code"].ToString());
    }
}
