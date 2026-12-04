using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ThreeMUrban.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddConfirmedOrderStatus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Orders_Status",
                table: "Orders");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Orders_Status",
                table: "Orders",
                sql: "[Status] IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Orders_Status",
                table: "Orders");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Orders_Status",
                table: "Orders",
                sql: "[Status] IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')");
        }
    }
}
