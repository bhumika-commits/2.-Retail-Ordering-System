using System.IdentityModel.Tokens.Jwt; using System.Security.Claims; using System.Text; using Microsoft.AspNetCore.Mvc; using Microsoft.EntityFrameworkCore; using Microsoft.IdentityModel.Tokens; using RetailOrderingSystem.Core;
namespace RetailOrderingSystem.API.Controllers;
public record RegisterDto(string Name, string Email, string Password); public record LoginDto(string Email, string Password);
[ApiController, Route("api/auth")]
public class AuthController(AppDbContext db, IConfiguration cfg) : ControllerBase {
  [HttpPost("register")] public async Task<IActionResult> Register(RegisterDto d) {
    if (string.IsNullOrWhiteSpace(d.Email) || d.Password?.Length < 6) return BadRequest("Valid email and password (6+ chars) required.");
    if (await db.Users.AnyAsync(u => u.Email == d.Email)) return Conflict("Email already registered.");
    var u = new User { Name = d.Name, Email = d.Email, PasswordHash = BCrypt.Net.BCrypt.HashPassword(d.Password) };
    db.Users.Add(u); await db.SaveChangesAsync(); return Ok(new { token = Token(u), u.Name, u.Role });
  }
  [HttpPost("login")] public async Task<IActionResult> Login(LoginDto d) {
    var u = await db.Users.FirstOrDefaultAsync(x => x.Email == d.Email);
    if (u == null || !BCrypt.Net.BCrypt.Verify(d.Password, u.PasswordHash)) return Unauthorized("Invalid credentials.");
    return Ok(new { token = Token(u), u.Name, u.Role });
  }
  string Token(User u) {
    var c = new[] { new Claim(ClaimTypes.NameIdentifier, u.Id.ToString()), new Claim(ClaimTypes.Role, u.Role), new Claim(ClaimTypes.Email, u.Email) };
    var k = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(cfg["Jwt:Key"]!));
    return new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(claims: c, expires: DateTime.UtcNow.AddHours(8), signingCredentials: new(k, SecurityAlgorithms.HmacSha256)));
  }
}
