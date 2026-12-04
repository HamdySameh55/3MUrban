using ThreeMUrban.Application.Carts.DTOs;

namespace ThreeMUrban.Application.Carts.Interfaces;

public interface IWishlistService
{
    Task<List<WishlistItemDto>> GetWishlistAsync(int userId, CancellationToken ct = default);
    Task<WishlistItemDto> AddToWishlistAsync(int userId, int productId, CancellationToken ct = default);
    Task RemoveFromWishlistAsync(int userId, int productId, CancellationToken ct = default);
}
