using Microsoft.EntityFrameworkCore;
using RetailOrderingSystem.Core;
namespace RetailOrderingSystem.API;
public class AppDbContext : DbContext {
  public AppDbContext(DbContextOptions<AppDbContext> o) : base(o) {}
  public DbSet<Category> Categories => Set<Category>(); public DbSet<Product> Products => Set<Product>();
  public DbSet<User> Users => Set<User>(); public DbSet<Order> Orders => Set<Order>(); public DbSet<OrderItem> OrderItems => Set<OrderItem>();
  protected override void OnModelCreating(ModelBuilder m) {
    m.Entity<User>().HasIndex(u => u.Email).IsUnique();
    m.Entity<Product>().Property(p => p.Price).HasPrecision(10,2);
    m.Entity<Order>().Property(p => p.Total).HasPrecision(10,2);
    m.Entity<OrderItem>().Property(p => p.UnitPrice).HasPrecision(10,2);
    m.Entity<OrderItem>().Property(p => p.CustomizationJson).HasMaxLength(2000);
  }
}
public static class Seed {
  public static void Run(AppDbContext db) {
    if (db.Users.Any()) return;
    db.Users.Add(new User{Name="Admin",Email="admin@retail.com",PasswordHash=BCrypt.Net.BCrypt.HashPassword("Admin@123"),Role="Admin"});
    var pz=new Category{Name="Pizza"}; var dr=new Category{Name="Cold Drinks"}; var br=new Category{Name="Breads"};
    db.Categories.AddRange(pz,dr,br); db.SaveChanges();
    db.Products.AddRange(
      new Product{Name="Margherita Pizza",Description="Classic cheese pizza",Price=249,Stock=50,CategoryId=pz.Id},
      new Product{Name="Farmhouse Pizza",Description="Loaded with veggies",Price=349,Stock=40,CategoryId=pz.Id},
      new Product{Name="Cola 500ml",Description="Chilled cola",Price=40,Stock=200,CategoryId=dr.Id},
      new Product{Name="Orange Soda 500ml",Description="Fizzy orange",Price=40,Stock=150,CategoryId=dr.Id},
      new Product{Name="Garlic Bread",Description="Toasted with butter",Price=99,Stock=80,CategoryId=br.Id},
      new Product{Name="Whole Wheat Bread",Description="Fresh loaf",Price=45,Stock=100,CategoryId=br.Id});
    db.SaveChanges();
  }
}
