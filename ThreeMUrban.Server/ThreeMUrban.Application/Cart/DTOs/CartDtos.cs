namespace ThreeMUrban.Application.Carts.DTOs;

public class CartDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public List<CartItemDto> Items { get; set; } = new();
    public int TotalItems { get; set; }
    public decimal Subtotal { get; set; }
    public decimal FreeShippingThreshold { get; set; } = 500m;
    public bool QualifiesForFreeShipping { get; set; }
    public decimal AmountNeededForFreeShipping { get; set; }
}

public class CartItemDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ProductNameEn { get; set; } = string.Empty;
    public string ProductNameAr { get; set; } = string.Empty;
    public string ProductSlug { get; set; } = string.Empty;
    public int VariantId { get; set; }
    public int Quantity { get; set; }
    public decimal Price { get; set; }
    public decimal PriceSnapshot { get; set; }
    public string? Size { get; set; }
    public string? ColorEn { get; set; }
    public string? ColorAr { get; set; }
    public string? Hex { get; set; }
    public string? ImageUrl { get; set; }
    public int AvailableStock { get; set; }
    public bool InStock { get; set; }
    public decimal LineTotal => Price * Quantity;
}

public class AddCartItemRequest
{
    public int ProductId { get; set; }
    public int VariantId { get; set; }
    public int Quantity { get; set; } = 1;
}

public class UpdateCartItemQuantityRequest
{
    public int Quantity { get; set; }
}

public class GuestCartItemDto
{
    public int ProductId { get; set; }
    public int VariantId { get; set; }
    public int Quantity { get; set; }
}

public class MergeCartRequest
{
    public string MergeOperationId { get; set; } = string.Empty;
    public List<GuestCartItemDto> Items { get; set; } = new();
}

public class ValidateGuestCartRequest
{
    public List<GuestCartItemDto> Items { get; set; } = new();
}

public class GuestCartValidationResultDto
{
    public List<CartItemDto> Items { get; set; } = new();
    public int TotalItems { get; set; }
    public decimal Subtotal { get; set; }
    public decimal FreeShippingThreshold { get; set; } = 500m;
    public bool QualifiesForFreeShipping { get; set; }
    public decimal AmountNeededForFreeShipping { get; set; }
    public List<string> Warnings { get; set; } = new();
}
