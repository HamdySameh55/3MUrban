using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ThreeMUrban.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class FixHexColorCheckConstraints : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_ProductColors_Hex",
                table: "ProductColors");

            migrationBuilder.DropCheckConstraint(
                name: "CK_OrderItems_HexSnapshot",
                table: "OrderItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_CartItems_HexSnapshot",
                table: "CartItems");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ProductColors_Hex",
                table: "ProductColors",
                sql: "[Hex] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");

            migrationBuilder.AddCheckConstraint(
                name: "CK_OrderItems_HexSnapshot",
                table: "OrderItems",
                sql: "[HexSnapshot] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");

            migrationBuilder.AddCheckConstraint(
                name: "CK_CartItems_HexSnapshot",
                table: "CartItems",
                sql: "[HexSnapshot] IS NULL OR [HexSnapshot] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_ProductColors_Hex",
                table: "ProductColors");

            migrationBuilder.DropCheckConstraint(
                name: "CK_OrderItems_HexSnapshot",
                table: "OrderItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_CartItems_HexSnapshot",
                table: "CartItems");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ProductColors_Hex",
                table: "ProductColors",
                sql: "[Hex] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");

            migrationBuilder.AddCheckConstraint(
                name: "CK_OrderItems_HexSnapshot",
                table: "OrderItems",
                sql: "[HexSnapshot] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");

            migrationBuilder.AddCheckConstraint(
                name: "CK_CartItems_HexSnapshot",
                table: "CartItems",
                sql: "[HexSnapshot] IS NULL OR [HexSnapshot] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'");
        }
    }
}
