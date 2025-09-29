using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KvizHub.Migrations
{
    /// <inheritdoc />
    public partial class AddDuelMatches : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "DuelMatches",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    RoomCode = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    QuizId = table.Column<int>(type: "int", nullable: false),
                    StartedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    FinishedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DuelMatches", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "DuelMatchPlayers",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DuelMatchId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    Username = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    Score = table.Column<int>(type: "int", nullable: false),
                    IsWinner = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DuelMatchPlayers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DuelMatchPlayers_DuelMatches_DuelMatchId",
                        column: x => x.DuelMatchId,
                        principalTable: "DuelMatches",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_DuelMatches_QuizId",
                table: "DuelMatches",
                column: "QuizId");

            migrationBuilder.CreateIndex(
                name: "IX_DuelMatches_StartedAt",
                table: "DuelMatches",
                column: "StartedAt");

            migrationBuilder.CreateIndex(
                name: "IX_DuelMatchPlayers_DuelMatchId",
                table: "DuelMatchPlayers",
                column: "DuelMatchId");

            migrationBuilder.CreateIndex(
                name: "IX_DuelMatchPlayers_UserId",
                table: "DuelMatchPlayers",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DuelMatchPlayers");

            migrationBuilder.DropTable(
                name: "DuelMatches");
        }
    }
}
