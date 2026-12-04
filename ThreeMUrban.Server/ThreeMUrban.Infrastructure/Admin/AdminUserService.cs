using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Admin.Interfaces;
using ThreeMUrban.Application.Auth;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Admin;

public class AdminUserService : IAdminUserService
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<User> _passwordHasher;

    public AdminUserService(AppDbContext db)
    {
        _db = db;
        _passwordHasher = new PasswordHasher<User>();
    }

    public async Task<PagedResult<AdminUserDto>> GetUsersAsync(string? role, UserStatus? status, string? search, int page = 1, int pageSize = 20, CancellationToken ct = default)
    {
        var query = _db.Users
            .AsNoTracking()
            .Include(u => u.Orders)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(role) && Enum.TryParse<UserRole>(role, true, out var r))
        {
            query = query.Where(u => u.Role == r);
        }

        if (status.HasValue)
        {
            query = query.Where(u => u.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(u => u.Name.ToLower().Contains(term) || u.Email.ToLower().Contains(term));
        }

        var total = await query.CountAsync(ct);
        var p = Math.Max(1, page);
        var ps = Math.Clamp(pageSize, 1, 100);

        var users = await query
            .OrderByDescending(u => u.CreatedAt)
            .Skip((p - 1) * ps)
            .Take(ps)
            .ToListAsync(ct);

        return new PagedResult<AdminUserDto>
        {
            Items = users.Select(u => new AdminUserDto
            {
                Id = u.Id,
                Name = u.Name,
                Email = u.Email,
                Role = u.Role.ToString(),
                Status = u.Status.ToString().ToLowerInvariant(),
                CreatedAt = u.CreatedAt,
                LastLoginAt = u.LastLoginAt,
                TotalOrders = u.Orders.Count
            }).ToList(),
            TotalCount = total,
            Page = p,
            PageSize = ps
        };
    }

    public async Task<AdminUserDto?> GetUserByIdAsync(int id, CancellationToken ct = default)
    {
        var u = await _db.Users
            .AsNoTracking()
            .Include(u => u.Orders)
            .FirstOrDefaultAsync(u => u.Id == id, ct);

        if (u == null) return null;

        return new AdminUserDto
        {
            Id = u.Id,
            Name = u.Name,
            Email = u.Email,
            Role = u.Role.ToString(),
            Status = u.Status.ToString().ToLowerInvariant(),
            CreatedAt = u.CreatedAt,
            LastLoginAt = u.LastLoginAt,
            TotalOrders = u.Orders.Count
        };
    }

    public async Task<AdminUserDto> UpdateUserStatusAsync(int id, UserStatus status, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "User not found.");

        user.Status = status;
        await _db.SaveChangesAsync(ct);

        return new AdminUserDto
        {
            Id = user.Id,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role.ToString(),
            Status = user.Status.ToString().ToLowerInvariant(),
            CreatedAt = user.CreatedAt,
            LastLoginAt = user.LastLoginAt,
            TotalOrders = await _db.Orders.CountAsync(o => o.UserId == user.Id, ct)
        };
    }

    public async Task<AdminUserDto> CreateAdminUserAsync(CreateAdminUserRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            throw new CatalogException("VALIDATION_ERROR", "Name is required.");
        if (string.IsNullOrWhiteSpace(request.Email) || !request.Email.Contains('@'))
            throw new CatalogException("VALIDATION_ERROR", "Valid email is required.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == normalizedEmail, ct))
            throw new CatalogException("DUPLICATE_EMAIL", "A user with this email already exists.");

        if (!PasswordValidator.IsValid(request.Password))
            throw new CatalogException("WEAK_PASSWORD", "Password must be at least 8 characters and contain uppercase, lowercase, digit, and special character.");

        var admin = new User
        {
            Name = request.Name.Trim(),
            Email = normalizedEmail,
            Role = UserRole.Admin,
            Status = UserStatus.Active,
            CreatedAt = DateTime.UtcNow
        };

        admin.PasswordHash = _passwordHasher.HashPassword(admin, request.Password);

        _db.Users.Add(admin);
        await _db.SaveChangesAsync(ct);

        return new AdminUserDto
        {
            Id = admin.Id,
            Name = admin.Name,
            Email = admin.Email,
            Role = admin.Role.ToString(),
            Status = admin.Status.ToString().ToLowerInvariant(),
            CreatedAt = admin.CreatedAt,
            LastLoginAt = null,
            TotalOrders = 0
        };
    }
}
