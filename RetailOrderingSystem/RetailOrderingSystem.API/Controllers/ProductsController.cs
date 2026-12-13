
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RetailOrderingSystem.Core;

namespace RetailOrderingSystem.API.Controllers;

[ApiController]
[Route("api")]
public class ProductsController(AppDbContext db) : ControllerBase
{
    // GET ALL CATEGORIES
    [HttpGet("categories")]
    public async Task<IActionResult> Cats()
    {
        var categories = await db.Categories
            .Select(c => new
            {
                c.Id,
                c.Name,
                ProductCount = db.Products.Count(p => p.CategoryId == c.Id)
            })
            .ToListAsync();

        return Ok(categories);
    }

    // ADD CATEGORY
    [Authorize(Roles = "Admin")]
    [HttpPost("categories")]
    public async Task<IActionResult> AddCat(Category c)
    {
        if (string.IsNullOrWhiteSpace(c.Name))
            return BadRequest("Category name is required.");

        var name = c.Name.Trim();

        if (await db.Categories.AnyAsync(x => x.Name.ToLower() == name.ToLower()))
            return BadRequest("Category already exists.");

        var category = new Category
        {
            Name = name
        };

        db.Categories.Add(category);
        await db.SaveChangesAsync();

        return Ok(category);
    }

    // UPDATE CATEGORY
    [Authorize(Roles = "Admin")]
    [HttpPut("categories/{id}")]
    public async Task<IActionResult> UpdateCat(int id, Category c)
    {
        if (string.IsNullOrWhiteSpace(c.Name))
            return BadRequest("Category name is required.");

        var category = await db.Categories.FindAsync(id);

        if (category == null)
            return NotFound("Category not found.");

        var name = c.Name.Trim();

        if (await db.Categories.AnyAsync(x =>
            x.Id != id && x.Name.ToLower() == name.ToLower()))
            return BadRequest("Another category with this name already exists.");

        category.Name = name;

        await db.SaveChangesAsync();

        return Ok(category);
    }

    // DELETE CATEGORY
    [Authorize(Roles = "Admin")]
    [HttpDelete("categories/{id}")]
    public async Task<IActionResult> DelCat(int id)
    {
        var category = await db.Categories.FindAsync(id);

        if (category == null)
            return NotFound("Category not found.");

        var hasProducts = await db.Products
            .AnyAsync(p => p.CategoryId == id);

        if (hasProducts)
            return BadRequest("Cannot delete this category because products are assigned to it.");

        db.Categories.Remove(category);
        await db.SaveChangesAsync();

        return NoContent();
    }

    // GET ALL PRODUCTS
    [HttpGet("products")]
    public async Task<IActionResult> List(int? categoryId, string? search)
    {
        var q = db.Products
            .Include(p => p.Category)
            .AsQueryable();

        if (categoryId != null)
            q = q.Where(p => p.CategoryId == categoryId);

        if (!string.IsNullOrWhiteSpace(search))
            q = q.Where(p => p.Name.Contains(search));

        return Ok(await q.ToListAsync());
    }

    // GET SINGLE PRODUCT
    [HttpGet("products/{id}")]
    public async Task<IActionResult> Get(int id)
    {
        var product = await db.Products
            .Include(p => p.Category)
            .FirstOrDefaultAsync(p => p.Id == id);

        return product == null ? NotFound() : Ok(product);
    }

    // ADD PRODUCT
    [Authorize(Roles = "Admin")]
    [HttpPost("products")]
    public async Task<IActionResult> Add(Product p)
    {
        if (p.Price <= 0 || p.Stock < 0)
            return BadRequest("Invalid price or stock.");

        var categoryExists = await db.Categories
            .AnyAsync(c => c.Id == p.CategoryId);

        if (!categoryExists)
            return BadRequest("Invalid category.");

        p.Category = null;

        db.Products.Add(p);
        await db.SaveChangesAsync();

        return Ok(p);
    }

    // UPDATE PRODUCT
    [Authorize(Roles = "Admin")]
    [HttpPut("products/{id}")]
    public async Task<IActionResult> Upd(int id, Product p)
    {
        var existing = await db.Products.FindAsync(id);

        if (existing == null)
            return NotFound();

        if (p.Price <= 0 || p.Stock < 0)
            return BadRequest("Invalid price or stock.");

        var categoryExists = await db.Categories
            .AnyAsync(c => c.Id == p.CategoryId);

        if (!categoryExists)
            return BadRequest("Invalid category.");

        existing.Name = p.Name;
        existing.Description = p.Description;
        existing.Price = p.Price;
        existing.Stock = p.Stock;
        existing.ImageUrl = p.ImageUrl;
        existing.CategoryId = p.CategoryId;

        await db.SaveChangesAsync();

        return Ok(existing);
    }

    // DELETE PRODUCT
    [Authorize(Roles = "Admin")]
    [HttpDelete("products/{id}")]
    public async Task<IActionResult> Del(int id)
    {
        var product = await db.Products.FindAsync(id);

        if (product == null)
            return NotFound();

        db.Products.Remove(product);
        await db.SaveChangesAsync();

        return NoContent();
    }

    // LOW STOCK PRODUCTS
    [Authorize(Roles = "Admin")]
    [HttpGet("products/low-stock")]
    public async Task<IActionResult> Low(int threshold = 10)
    {
        return Ok(await db.Products
            .Where(p => p.Stock <= threshold)
            .ToListAsync());
    }
}
