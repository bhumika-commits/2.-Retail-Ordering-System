
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RetailOrderingSystem.Core;

namespace RetailOrderingSystem.API.Controllers;

public record CartLine(int ProductId, int Quantity, string? Size = null, string? Crust = null, List<string>? Toppings = null);

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController(AppDbContext db) : ControllerBase
{
    int Uid => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost]
    public async Task<IActionResult> Place(List<CartLine> lines)
    {
        if (lines == null || lines.Count == 0)
            return BadRequest("Cart is empty.");

        var order = new Order { UserId = Uid };

        foreach (var line in lines)
        {
            var product = await db.Products.FindAsync(line.ProductId);

            if (product == null || line.Quantity <= 0)
                return BadRequest("Invalid item.");

            if (product.Stock < line.Quantity)
                return BadRequest($"Insufficient stock for {product.Name}.");

            product.Stock -= line.Quantity;
            decimal unitPrice = product.Price;
            string? customizationJson = null;
            if (line.Size != null || line.Crust != null || line.Toppings != null)
            {
                var sizes = new Dictionary<string, decimal> { ["Small"] = 0m, ["Medium"] = 60m, ["Large"] = 120m };
                var crusts = new Dictionary<string, decimal> { ["Thin Crust"] = 0m, ["Regular Crust"] = 0m, ["Cheese Burst"] = 50m };
                var toppingPrices = new Dictionary<string, decimal> { ["Extra Cheese"] = 25m, ["Onion"] = 10m, ["Capsicum"] = 10m, ["Mushroom"] = 20m, ["Jalapeno"] = 15m, ["Sweet Corn"] = 15m, ["Paneer"] = 30m, ["Olives"] = 20m };
                var size = line.Size ?? "Medium"; var crust = line.Crust ?? "Regular Crust"; var toppings = line.Toppings ?? new();
                if (!sizes.ContainsKey(size) || !crusts.ContainsKey(crust) || toppings.Count > 8 || toppings.Distinct().Count() != toppings.Count || toppings.Any(t => !toppingPrices.ContainsKey(t))) return BadRequest("Invalid pizza customization.");
                unitPrice += sizes[size] + crusts[crust] + toppings.Sum(t => toppingPrices[t]);
                customizationJson = System.Text.Json.JsonSerializer.Serialize(new { size, crust, toppings });
            }
            order.Total += unitPrice * line.Quantity;
            order.Items.Add(new OrderItem { ProductId = product.Id, Quantity = line.Quantity, UnitPrice = unitPrice, CustomizationJson = customizationJson });
        }

        db.Orders.Add(order);
        await db.SaveChangesAsync();

        return Ok(order);
    }

    [HttpGet("mine")]
    public async Task<IActionResult> Mine()
    {
        return Ok(await db.Orders
            .Include(o => o.Items)
            .Where(o => o.UserId == Uid)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync());
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<IActionResult> All()
    {
        var orders = await (
            from order in db.Orders
            join user in db.Users
                on order.UserId equals user.Id
            orderby order.CreatedAt descending
            select new
            {
                id = order.Id,
                customer = user.Name,
                date = order.CreatedAt,
                amount = order.Total,
                status = order.Status
            }
        ).ToListAsync();

        return Ok(orders);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id}/status")]
    public async Task<IActionResult> Status(int id, [FromBody] string status)
    {
        var order = await db.Orders.FindAsync(id);

        if (order == null)
            return NotFound();

        if (!new[]
        {
            "Placed",
            "Preparing",
            "OutForDelivery",
            "Delivered",
            "Cancelled"
        }.Contains(status))
        {
            return BadRequest("Invalid status.");
        }

        order.Status = status;
        await db.SaveChangesAsync();

        return Ok(order);
    }
}
