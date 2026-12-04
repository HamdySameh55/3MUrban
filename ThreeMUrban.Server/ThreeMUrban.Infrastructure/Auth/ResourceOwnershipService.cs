using System.Security.Claims;
using ThreeMUrban.Application.Auth;

namespace ThreeMUrban.Infrastructure.Auth;

/// <summary>
/// Implementation of resource ownership authorization (A3 / Decision register).
/// Allows access if principal has Admin role OR principal.Id matches resource.UserId.
/// </summary>
public sealed class ResourceOwnershipService : IResourceOwnershipService
{
    public bool IsOwnerOrAdmin(ClaimsPrincipal principal, int resourceOwnerId)
    {
        if (principal.IsInRole("Admin"))
            return true;

        var sub = principal.FindFirstValue(ClaimTypes.NameIdentifier)
               ?? principal.FindFirstValue("sub");

        return int.TryParse(sub, out var userId) && userId == resourceOwnerId;
    }

    public bool IsOwnerOrAdmin(ClaimsPrincipal principal, IHasOwner resource)
    {
        return IsOwnerOrAdmin(principal, resource.UserId);
    }
}
