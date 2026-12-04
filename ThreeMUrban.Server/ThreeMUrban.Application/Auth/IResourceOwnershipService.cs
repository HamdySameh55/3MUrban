using System.Security.Claims;

namespace ThreeMUrban.Application.Auth;

/// <summary>
/// Represents a resource that is owned by a specific user.
/// Foundation for resource ownership authorization (carts, orders, addresses, wishlist).
/// </summary>
public interface IHasOwner
{
    int UserId { get; }
}

/// <summary>
/// Verifies whether a user principal is authorized to access a user-owned resource.
/// Rule: Allowed if the user is the owner, or if the user has the Admin role.
/// </summary>
public interface IResourceOwnershipService
{
    bool IsOwnerOrAdmin(ClaimsPrincipal principal, int resourceOwnerId);
    bool IsOwnerOrAdmin(ClaimsPrincipal principal, IHasOwner resource);
}
