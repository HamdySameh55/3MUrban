using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Catalog.Interfaces;
using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.API.Controllers.Admin;

[ApiController]
[Route("api/admin/products")]
[Authorize(Policy = "AdminOnly")]
public class AdminProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public AdminProductsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] ProductFilterParameters parameters, CancellationToken ct)
    {
        var result = await _productService.GetProductsAsync(parameters, ct);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        var product = await _productService.GetProductByIdOrSlugAsync(id.ToString(), includeInactive: true, ct);
        if (product is null)
            return NotFound(new { code = "NOT_FOUND", message = "Product not found." });

        return Ok(product);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateProductRequest request, CancellationToken ct)
    {
        try
        {
            var product = await _productService.CreateProductAsync(request, ct);
            return CreatedAtAction(nameof(GetById), new { id = product.Id }, product);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateProductRequest request, CancellationToken ct)
    {
        try
        {
            var product = await _productService.UpdateProductAsync(id, request, ct);
            return Ok(product);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> SetStatus(int id, [FromBody] SetProductStatusRequest request, CancellationToken ct)
    {
        try
        {
            var product = await _productService.SetProductStatusAsync(id, request.Status, ct);
            return Ok(product);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        try
        {
            await _productService.DeleteProductAsync(id, ct);
            return NoContent();
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    // Color Management
    [HttpPost("{id:int}/colors")]
    public async Task<IActionResult> AddColor(int id, [FromBody] CreateProductColorRequest request, CancellationToken ct)
    {
        try
        {
            var color = await _productService.AddColorAsync(id, request, ct);
            return Ok(color);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPut("{id:int}/colors/{colorId:int}")]
    public async Task<IActionResult> UpdateColor(int id, int colorId, [FromBody] UpdateProductColorRequest request, CancellationToken ct)
    {
        try
        {
            var color = await _productService.UpdateColorAsync(id, colorId, request, ct);
            return Ok(color);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpDelete("{id:int}/colors/{colorId:int}")]
    public async Task<IActionResult> DeleteColor(int id, int colorId, CancellationToken ct)
    {
        try
        {
            await _productService.DeleteColorAsync(id, colorId, ct);
            return NoContent();
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    // Variant Management
    [HttpPost("{id:int}/variants")]
    public async Task<IActionResult> AddVariant(int id, [FromBody] CreateProductVariantRequest request, CancellationToken ct)
    {
        try
        {
            var variant = await _productService.AddVariantAsync(id, request, ct);
            return Ok(variant);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPatch("{id:int}/variants/{variantId:int}/stock")]
    public async Task<IActionResult> UpdateStock(int id, int variantId, [FromBody] UpdateVariantStockRequest request, CancellationToken ct)
    {
        try
        {
            var variant = await _productService.UpdateVariantStockAsync(id, variantId, request.StockQuantity, ct);
            return Ok(variant);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpDelete("{id:int}/variants/{variantId:int}")]
    public async Task<IActionResult> DeleteVariant(int id, int variantId, CancellationToken ct)
    {
        try
        {
            await _productService.DeleteVariantAsync(id, variantId, ct);
            return NoContent();
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }
}

public class SetProductStatusRequest
{
    public ProductStatus Status { get; set; }
}
