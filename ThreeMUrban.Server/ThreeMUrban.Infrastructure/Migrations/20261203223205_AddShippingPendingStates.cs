using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ThreeMUrban.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddShippingPendingStates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Orders_ShippingMethod",
                table: "Orders");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Orders_ShippingMethod",
                table: "Orders",
                sql: "[ShippingMethod] IN ('standard', 'express', 'pending', 'confirmed')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Orders_ShippingMethod",
                table: "Orders");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Orders_ShippingMethod",
                table: "Orders",
                sql: "[ShippingMethod] IN ('standard', 'express')");
        }
    }
}
