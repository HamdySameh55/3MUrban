using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Interfaces;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet]
    public async Task<IActionResult> GetProducts([FromQuery] ProductFilterParameters parameters, CancellationToken ct)
    {
        // Public endpoint only serves Active products
        parameters.Status = Core.Enums.ProductStatus.Active;
        var result = await _productService.GetProductsAsync(parameters, ct);
        return Ok(result);
    }

    [HttpGet("{idOrSlug}")]
    public async Task<IActionResult> GetProduct(string idOrSlug, CancellationToken ct)
    {
        var product = await _productService.GetProductByIdOrSlugAsync(idOrSlug, includeInactive: false, ct);
        if (product is null)
            return NotFound(new { code = "NOT_FOUND", message = "Product not found." });

        return Ok(product);
    }
}
