using System.Security.Claims;
using ThreeMUrban.Application.Auth;
using ThreeMUrban.Infrastructure.Auth;
using Xunit;

namespace ThreeMUrban.Tests.Auth;

/// <summary>
/// Unit tests for resource ownership authorization foundation (A3 / Item 12).
/// Verifies that:
/// - A resource owner is authorized to access their own resource.
/// - A different customer is NOT authorized to access another customer's resource.
/// - An Admin is authorized to access any resource.
/// </summary>
public sealed class ResourceOwnershipTests
{
    private sealed record TestOwnedResource(int UserId) : IHasOwner;

    private readonly IResourceOwnershipService _service = new ResourceOwnershipService();

    private static ClaimsPrincipal CreatePrincipal(int userId, string role)
    {
        var identity = new ClaimsIdentity(new[]
        {
            new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
            new Claim(ClaimTypes.Role, role)
        }, "TestAuth");

        return new ClaimsPrincipal(identity);
    }

    [Fact]
    public void Owner_IsAuthorized_ToAccessOwnResource()
    {
        var principal = CreatePrincipal(userId: 42, role: "Customer");
        var resource  = new TestOwnedResource(UserId: 42);

        var authorized = _service.IsOwnerOrAdmin(principal, resource);

        Assert.True(authorized);
    }

    [Fact]
    public void DifferentCustomer_IsNotAuthorized_ToAccessAnotherCustomerResource()
    {
        var principal = CreatePrincipal(userId: 99, role: "Customer");
        var resource  = new TestOwnedResource(UserId: 42);

        var authorized = _service.IsOwnerOrAdmin(principal, resource);

        Assert.False(authorized);
    }

    [Fact]
    public void Admin_IsAuthorized_ToAccessAnyCustomerResource()
    {
        var principal = CreatePrincipal(userId: 1, role: "Admin");
        var resource  = new TestOwnedResource(UserId: 42);

        var authorized = _service.IsOwnerOrAdmin(principal, resource);

        Assert.True(authorized);
    }

    [Fact]
    public void OwnerIdOverload_MatchesBehavior()
    {
        var owner = CreatePrincipal(userId: 10, role: "Customer");
        var nonOwner = CreatePrincipal(userId: 11, role: "Customer");
        var admin = CreatePrincipal(userId: 1, role: "Admin");

        Assert.True(_service.IsOwnerOrAdmin(owner, 10));
        Assert.False(_service.IsOwnerOrAdmin(nonOwner, 10));
        Assert.True(_service.IsOwnerOrAdmin(admin, 10));
    }
}
