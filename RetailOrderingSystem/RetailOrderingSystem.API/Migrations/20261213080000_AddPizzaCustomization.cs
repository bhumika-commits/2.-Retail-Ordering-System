
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using RetailOrderingSystem.API;

#nullable disable

namespace RetailOrderingSystem.API.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261213080000_AddPizzaCustomization")]
public partial class AddPizzaCustomization : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "CustomizationJson",
            table: "OrderItems",
            type: "nvarchar(2000)",
            maxLength: 2000,
            nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "CustomizationJson",
            table: "OrderItems");
    }
}
