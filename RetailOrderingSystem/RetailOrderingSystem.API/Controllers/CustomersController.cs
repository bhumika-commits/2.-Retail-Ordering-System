
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RetailOrderingSystem.Core;

namespace RetailOrderingSystem.API.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/customers")]
public class CustomersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetCustomers()
    {
        var customers = await db.Users
            .AsNoTracking()
            .Where(u => u.Role == "Customer")
            .OrderBy(u => u.Name)
            .Select(u => new
            {
                u.Id,
                u.Name,
                u.Email,
                u.Role,
                OrderCount = db.Orders.Count(o => o.UserId == u.Id)
            })
            .ToListAsync();

        return Ok(customers);
    }
}
