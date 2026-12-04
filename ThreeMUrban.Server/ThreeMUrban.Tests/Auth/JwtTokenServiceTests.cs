using Microsoft.Extensions.Configuration;
using ThreeMUrban.Infrastructure.Auth;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>Unit tests for JwtTokenService.</summary>
public sealed class JwtTokenServiceTests
{
    private static JwtTokenService CreateService() =>
        new(new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"]      = "UNIT_TEST_SECRET_KEY_32CHARS_MINIMUM",
                ["Jwt:Issuer"]   = "ThreeMUrban",
                ["Jwt:Audience"] = "ThreeMUrban",
            })
            .Build());

    [Fact]
    public void CreateToken_ReturnsNonEmptyString()
    {
        var svc   = CreateService();
        var token = svc.CreateToken(1, "user@test.com", "Customer");
        Assert.False(string.IsNullOrWhiteSpace(token));
    }

    [Fact]
    public void ValidateToken_ValidToken_ReturnsUserId()
    {
        var svc   = CreateService();
        var token = svc.CreateToken(42, "user@test.com", "Customer");
        var id    = svc.ValidateToken(token);
        Assert.Equal(42, id);
    }

    [Fact]
    public void ValidateToken_TamperedToken_ReturnsNull()
    {
        var svc   = CreateService();
        var token = svc.CreateToken(1, "user@test.com", "Customer") + "TAMPERED";
        var id    = svc.ValidateToken(token);
        Assert.Null(id);
    }

    [Fact]
    public void ValidateToken_EmptyString_ReturnsNull()
    {
        var svc = CreateService();
        var id  = svc.ValidateToken(string.Empty);
        Assert.Null(id);
    }
}
