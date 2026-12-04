using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ThreeMUrban.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddProductSizeMeasurements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SizeMeasurementsJson",
                table: "Products",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SizeMeasurementsJson",
                table: "Products");
        }
    }
}
