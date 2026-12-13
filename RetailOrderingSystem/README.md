# Retail Ordering & Inventory System - Backend (Phase 1)
Requires: .NET 8 SDK, SQL Server (edit connection string in RetailOrderingSystem.API/appsettings.json).
Run: cd RetailOrderingSystem.API && dotnet run   -> open /swagger
Admin login: admin@retail.com / Admin@123  (register new users for customer role)
Flow: POST /api/auth/login -> copy token -> Swagger "Authorize" (paste: Bearer <token>) -> try endpoints.
Endpoints: auth/register, auth/login, categories, products (+search, categoryId, low-stock), orders (place, mine, all, status).
Not yet built: Angular frontend, admin dashboard, brands/packaging/reviews/payments, xUnit tests, Docker.
