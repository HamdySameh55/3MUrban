using ThreeMUrban.Application.Carts.DTOs;

namespace ThreeMUrban.Application.Carts.Interfaces;

public interface ICartService
{
    Task<CartDto> GetCartAsync(int userId, CancellationToken ct = default);
    Task<CartDto> AddItemAsync(int userId, AddCartItemRequest request, CancellationToken ct = default);
    Task<CartDto> UpdateItemQuantityAsync(int userId, int cartItemId, int quantity, CancellationToken ct = default);
    Task<CartDto> RemoveItemAsync(int userId, int cartItemId, CancellationToken ct = default);
    Task ClearCartAsync(int userId, CancellationToken ct = default);
    Task<CartDto> MergeGuestCartAsync(int userId, MergeCartRequest request, CancellationToken ct = default);
    Task<GuestCartValidationResultDto> ValidateGuestCartAsync(ValidateGuestCartRequest request, CancellationToken ct = default);
}
