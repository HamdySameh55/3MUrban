using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ThreeMUrban.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSizeGuides : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SizeGuides",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TitleEn = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    TitleAr = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    DescriptionEn = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    DescriptionAr = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    ImageUrl = table.Column<string>(type: "varchar(255)", unicode: false, maxLength: 255, nullable: true),
                    StorageKey = table.Column<string>(type: "varchar(500)", unicode: false, maxLength: 500, nullable: true),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()"),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SizeGuides", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SizeGuideCategories",
                columns: table => new
                {
                    SizeGuideId = table.Column<int>(type: "int", nullable: false),
                    CategoryId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SizeGuideCategories", x => new { x.SizeGuideId, x.CategoryId });
                    table.ForeignKey(
                        name: "FK_SizeGuideCategories_Categories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "Categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SizeGuideCategories_SizeGuides_SizeGuideId",
                        column: x => x.SizeGuideId,
                        principalTable: "SizeGuides",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SizeGuideMeasurements",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SizeGuideId = table.Column<int>(type: "int", nullable: false),
                    SizeLabel = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    MeasurementNameEn = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    MeasurementNameAr = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Value = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SizeGuideMeasurements", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SizeGuideMeasurements_SizeGuides_SizeGuideId",
                        column: x => x.SizeGuideId,
                        principalTable: "SizeGuides",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SizeGuideCategories_CategoryId",
                table: "SizeGuideCategories",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_SizeGuideMeasurements_SizeGuideId",
                table: "SizeGuideMeasurements",
                column: "SizeGuideId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SizeGuideCategories");

            migrationBuilder.DropTable(
                name: "SizeGuideMeasurements");

            migrationBuilder.DropTable(
                name: "SizeGuides");
        }
    }
}
