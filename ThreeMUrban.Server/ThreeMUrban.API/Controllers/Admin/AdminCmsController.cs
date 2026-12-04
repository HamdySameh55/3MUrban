using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.CMS.DTOs;
using ThreeMUrban.Application.CMS.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;

namespace ThreeMUrban.API.Controllers.Admin;

[ApiController]
[Route("api/admin/cms")]
[Authorize(Policy = "AdminOnly")]
public class AdminCmsController : ControllerBase
{
    private readonly ICmsService _cms;

    public AdminCmsController(ICmsService cms) => _cms = cms;

    // Hero slides
    [HttpGet("hero-slides")]
    public async Task<IActionResult> GetHeroSlides(CancellationToken ct)
        => Ok(await _cms.GetAllHeroSlidesAsync(ct));

    [HttpPost("hero-slides")]
    public async Task<IActionResult> CreateHeroSlide([FromBody] CreateHeroSlideRequest request, CancellationToken ct)
    {
        try { return Ok(await _cms.CreateHeroSlideAsync(request, ct)); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    [HttpPut("hero-slides/{id:int}")]
    public async Task<IActionResult> UpdateHeroSlide(int id, [FromBody] UpdateHeroSlideRequest request, CancellationToken ct)
    {
        try { return Ok(await _cms.UpdateHeroSlideAsync(id, request, ct)); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    [HttpPatch("hero-slides/{id:int}/image")]
    public async Task<IActionResult> UploadHeroImage(int id, IFormFile file, CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { code = "INVALID_IMAGE", message = "Image file is required." });
        try
        {
            using var stream = file.OpenReadStream();
            var dto = await _cms.UploadHeroImageAsync(id, stream, file.FileName, file.ContentType, ct);
            return Ok(dto);
        }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    [HttpDelete("hero-slides/{id:int}")]
    public async Task<IActionResult> DeleteHeroSlide(int id, CancellationToken ct)
    {
        try { await _cms.DeleteHeroSlideAsync(id, ct); return NoContent(); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    // Ticker
    [HttpGet("ticker/enabled")]
    public async Task<IActionResult> GetTickerEnabled(CancellationToken ct)
        => Ok(new { enabled = await _cms.IsTickerEnabledAsync(ct) });

    [HttpPut("ticker/enabled")]
    public async Task<IActionResult> SetTickerEnabled([FromBody] bool enabled, CancellationToken ct)
    {
        await _cms.SetTickerEnabledAsync(enabled, ct);
        return NoContent();
    }

    [HttpGet("announcements")]
    public async Task<IActionResult> GetAnnouncements(CancellationToken ct)
        => Ok(await _cms.GetAllAnnouncementsAsync(ct));

    [HttpPost("announcements")]
    public async Task<IActionResult> CreateAnnouncement([FromBody] CreateAnnouncementRequest request, CancellationToken ct)
    {
        try { return Ok(await _cms.CreateAnnouncementAsync(request, ct)); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    [HttpPut("announcements/{id:int}")]
    public async Task<IActionResult> UpdateAnnouncement(int id, [FromBody] UpdateAnnouncementRequest request, CancellationToken ct)
    {
        try { return Ok(await _cms.UpdateAnnouncementAsync(id, request, ct)); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    [HttpDelete("announcements/{id:int}")]
    public async Task<IActionResult> DeleteAnnouncement(int id, CancellationToken ct)
    {
        try { await _cms.DeleteAnnouncementAsync(id, ct); return NoContent(); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    // Size guides
    [HttpGet("size-guides")]
    public async Task<IActionResult> GetSizeGuides(CancellationToken ct)
        => Ok(await _cms.GetAllSizeGuidesAsync(ct));

    [HttpPost("size-guides")]
    public async Task<IActionResult> CreateSizeGuide([FromBody] CreateSizeGuideRequest request, CancellationToken ct)
    {
        try { return Ok(await _cms.CreateSizeGuideAsync(request, ct)); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    [HttpPut("size-guides/{id:int}")]
    public async Task<IActionResult> UpdateSizeGuide(int id, [FromBody] UpdateSizeGuideRequest request, CancellationToken ct)
    {
        try { return Ok(await _cms.UpdateSizeGuideAsync(id, request, ct)); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    [HttpPatch("size-guides/{id:int}/image")]
    public async Task<IActionResult> UploadSizeGuideImage(int id, IFormFile file, CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { code = "INVALID_IMAGE", message = "Image file is required." });
        try
        {
            using var stream = file.OpenReadStream();
            var dto = await _cms.UploadSizeGuideImageAsync(id, stream, file.FileName, file.ContentType, ct);
            return Ok(dto);
        }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }

    [HttpDelete("size-guides/{id:int}")]
    public async Task<IActionResult> DeleteSizeGuide(int id, CancellationToken ct)
    {
        try { await _cms.DeleteSizeGuideAsync(id, ct); return NoContent(); }
        catch (CatalogException ex) { return BadRequest(new { code = ex.Code, message = ex.Message }); }
    }
}