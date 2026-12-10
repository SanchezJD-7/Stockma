using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Stockma.Infrastructure.Persistence.Migrations
{
    public partial class AddTenantDirectoryFields : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "updated_at",
                table: "tenants",
                type: "timestamp with time zone",
                nullable: false,
                defaultValueSql: "now()");

            migrationBuilder.Sql(
                """
                UPDATE tenants
                SET updated_at = created_at
                WHERE updated_at <> created_at;
                """);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "last_activity_at",
                table: "tenants",
                type: "timestamp with time zone",
                nullable: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "updated_at", table: "tenants");
            migrationBuilder.DropColumn(name: "last_activity_at", table: "tenants");
        }
    }
}
