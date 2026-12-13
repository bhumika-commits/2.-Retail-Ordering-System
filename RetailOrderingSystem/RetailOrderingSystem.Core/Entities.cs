namespace RetailOrderingSystem.Core;
public class Category { public int Id {get;set;} public string Name {get;set;}=""; }
public class Product { public int Id {get;set;} public string Name {get;set;}=""; public string Description {get;set;}=""; public decimal Price {get;set;} public int Stock {get;set;} public string ImageUrl {get;set;}=""; public int CategoryId {get;set;} public Category? Category {get;set;} }
public class User { public int Id {get;set;} public string Name {get;set;}=""; public string Email {get;set;}=""; public string PasswordHash {get;set;}=""; public string Role {get;set;}="Customer"; }
public class Order { public int Id {get;set;} public int UserId {get;set;} public decimal Total {get;set;} public string Status {get;set;}="Placed"; public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public List<OrderItem> Items {get;set;}=new(); }
public class OrderItem { public int Id {get;set;} public int OrderId {get;set;} public int ProductId {get;set;} public int Quantity {get;set;} public decimal UnitPrice {get;set;} public string? CustomizationJson {get;set;} }
