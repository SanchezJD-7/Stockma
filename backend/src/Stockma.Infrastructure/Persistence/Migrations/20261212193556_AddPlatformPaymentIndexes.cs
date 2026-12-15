using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Stockma.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPlatformPaymentIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_platform_payments_tenant_id",
                table: "platform_payments");

            migrationBuilder.CreateIndex(
                name: "ix_platform_payments_date_id",
                table: "platform_payments",
                columns: new[] { "date", "id" });

            migrationBuilder.CreateIndex(
                name: "ix_platform_payments_status_date",
                table: "platform_payments",
                columns: new[] { "status", "date" });

            migrationBuilder.CreateIndex(
                name: "ix_platform_payments_tenant_id_date",
                table: "platform_payments",
                columns: new[] { "tenant_id", "date" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_platform_payments_date_id",
                table: "platform_payments");

            migrationBuilder.DropIndex(
                name: "ix_platform_payments_status_date",
                table: "platform_payments");

            migrationBuilder.DropIndex(
                name: "ix_platform_payments_tenant_id_date",
                table: "platform_payments");

            migrationBuilder.CreateIndex(
                name: "IX_platform_payments_tenant_id",
                table: "platform_payments",
                column: "tenant_id");
        }
    }
}
