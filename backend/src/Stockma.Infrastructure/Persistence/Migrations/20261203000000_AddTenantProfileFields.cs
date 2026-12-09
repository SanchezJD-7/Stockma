using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Stockma.Infrastructure.Persistence.Migrations
{
    public partial class AddTenantProfileFields : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "name",
                table: "tenants",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.Sql(
                """
                UPDATE tenants
                SET name = 'Tenant ' || LEFT(REPLACE(id::text, '-', ''), 8)
                WHERE name IS NULL OR BTRIM(name) = '';
                """);

            migrationBuilder.AlterColumn<string>(
                name: "name",
                table: "tenants",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(200)",
                oldMaxLength: 200,
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "business_type",
                table: "tenants",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "plan",
                table: "tenants",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "status",
                table: "tenants",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "created_at",
                table: "tenants",
                type: "timestamp with time zone",
                nullable: false,
                defaultValueSql: "now()");

            migrationBuilder.AddColumn<string>(
                name: "city",
                table: "tenants",
                type: "character varying(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "contact_phone",
                table: "tenants",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "name", table: "tenants");
            migrationBuilder.DropColumn(name: "business_type", table: "tenants");
            migrationBuilder.DropColumn(name: "plan", table: "tenants");
            migrationBuilder.DropColumn(name: "status", table: "tenants");
            migrationBuilder.DropColumn(name: "created_at", table: "tenants");
            migrationBuilder.DropColumn(name: "city", table: "tenants");
            migrationBuilder.DropColumn(name: "contact_phone", table: "tenants");
        }
    }
}
