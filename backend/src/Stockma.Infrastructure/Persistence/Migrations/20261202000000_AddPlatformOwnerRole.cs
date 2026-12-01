using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Stockma.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPlatformOwnerRole : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                INSERT INTO roles (id, name, normalized_name, concurrency_stamp)
                VALUES
                    ('0199a1b2-0001-7000-8000-000000000003', 'PlatformOwner', 'PLATFORMOWNER', gen_random_uuid()::text)
                ON CONFLICT (normalized_name) DO NOTHING;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM roles
                WHERE normalized_name = 'PLATFORMOWNER'
                  AND NOT EXISTS (
                      SELECT 1
                      FROM user_roles ur
                      WHERE ur.role_id = roles.id
                  );
                """);
        }
    }
}
