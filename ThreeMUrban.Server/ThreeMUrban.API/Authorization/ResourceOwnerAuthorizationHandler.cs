using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using ThreeMUrban.Application.Auth;

namespace ThreeMUrban.API.Authorization;

public sealed class ResourceOwnerRequirement : IAuthorizationRequirement { }

public sealed class ResourceOwnerAuthorizationHandler : AuthorizationHandler<ResourceOwnerRequirement, IHasOwner>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        ResourceOwnerRequirement requirement,
        IHasOwner resource)
    {
        if (context.User.IsInRole("Admin"))
        {
            context.Succeed(requirement);
            return Task.CompletedTask;
        }

        var sub = context.User.FindFirstValue(ClaimTypes.NameIdentifier)
               ?? context.User.FindFirstValue("sub");

        if (int.TryParse(sub, out var userId) && userId == resource.UserId)
        {
            context.Succeed(requirement);
        }

        return Task.CompletedTask;
    }
}
