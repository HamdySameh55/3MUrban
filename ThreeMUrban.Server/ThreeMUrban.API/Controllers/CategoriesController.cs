using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Catalog.Interfaces;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class CategoriesController : ControllerBase
{
    private readonly ICategoryService _categoryService;

    public CategoriesController(ICategoryService categoryService)
    {
        _categoryService = categoryService;
    }

    [HttpGet]
    public async Task<IActionResult> GetCategories(CancellationToken ct)
    {
        var categories = await _categoryService.GetAllCategoriesAsync(includeInactive: false, ct);
        return Ok(categories);
    }

    [HttpGet("{idOrSlug}")]
    public async Task<IActionResult> GetCategory(string idOrSlug, CancellationToken ct)
    {
        var category = await _categoryService.GetCategoryByIdOrSlugAsync(idOrSlug, ct);
        if (category is null)
            return NotFound(new { code = "NOT_FOUND", message = "Category not found." });

        return Ok(category);
    }
}
