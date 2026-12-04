using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Catalog.Interfaces;

namespace ThreeMUrban.API.Controllers.Admin;

[ApiController]
[Route("api/admin/products/{productId:int}/images")]
[Authorize(Policy = "AdminOnly")]
public class AdminProductImagesController : ControllerBase
{
    private readonly IProductImageService _imageService;

    public AdminProductImagesController(IProductImageService imageService)
    {
        _imageService = imageService;
    }

    [HttpPost]
    [RequestSizeLimit(10 * 1024 * 1024)] // 10 MB request limit
    public async Task<IActionResult> UploadImage(
        int productId,
        [FromForm] IFormFile file,
        [FromForm] int? colorId,
        [FromForm] bool isPrimary,
        [FromForm] int displayOrder,
        CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { code = "INVALID_IMAGE", message = "No file uploaded." });

        try
        {
            using var stream = file.OpenReadStream();
            var result = await _imageService.UploadImageAsync(
                productId,
                stream,
                file.FileName,
                file.ContentType,
                colorId,
                isPrimary,
                displayOrder,
                ct);

            return Created($"/api/admin/products/{productId}/images/{result.Id}", result);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPatch("{imageId:int}/primary")]
    public async Task<IActionResult> SetPrimary(int productId, int imageId, CancellationToken ct)
    {
        try
        {
            var result = await _imageService.SetPrimaryAsync(productId, imageId, ct);
            return Ok(result);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPatch("reorder")]
    public async Task<IActionResult> Reorder(int productId, [FromBody] ReorderImagesRequest request, CancellationToken ct)
    {
        try
        {
            await _imageService.ReorderImagesAsync(productId, request.Items, ct);
            return NoContent();
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpDelete("{imageId:int}")]
    public async Task<IActionResult> Delete(int productId, int imageId, CancellationToken ct)
    {
        try
        {
            await _imageService.DeleteImageAsync(productId, imageId, ct);
            return NoContent();
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }
}
