using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Admin.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.API.Controllers.Admin;

[ApiController]
[Route("api/admin/users")]
[Authorize(Policy = "AdminOnly")]
public class AdminUsersController : ControllerBase
{
    private readonly IAdminUserService _userService;

    public AdminUsersController(IAdminUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<IActionResult> GetUsers(
        [FromQuery] string? role,
        [FromQuery] UserStatus? status,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        var result = await _userService.GetUsersAsync(role, status, search, page, pageSize, ct);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetUserById(int id, CancellationToken ct)
    {
        var user = await _userService.GetUserByIdAsync(id, ct);
        if (user == null)
            return NotFound(new { code = "NOT_FOUND", message = "User not found." });

        return Ok(user);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateUserStatusRequest request, CancellationToken ct)
    {
        try
        {
            var updated = await _userService.UpdateUserStatusAsync(id, request.Status, ct);
            return Ok(updated);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPost]
    public async Task<IActionResult> CreateAdmin([FromBody] CreateAdminUserRequest request, CancellationToken ct)
    {
        try
        {
            var admin = await _userService.CreateAdminUserAsync(request, ct);
            return Created($"/api/admin/users/{admin.Id}", admin);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }
}
