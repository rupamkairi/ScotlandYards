import { gameResultEnum } from "../../db/schema";
import { Game, Move, Player } from "../../types";
import { createMovementValidation } from "./movementValidation";

export type GameResult = (typeof gameResultEnum)[number];

export type WinCondition = {
  isGameOver: (game: Game, players: Player[], moves: Move[]) => boolean;
  getWinner: (
    game: Game,
    players: Player[],
    moves: Move[]
  ) => GameResult | null;
  getGameEndReason: (
    game: Game,
    players: Player[],
    moves: Move[]
  ) => string | null;
  checkCatchCondition: (players: Player[]) => boolean;
  checkTimeoutCondition: (game: Game) => boolean;
  checkNoMovesCondition: (players: Player[]) => boolean;
};

class WinConditionImpl implements WinCondition {
  private movementValidation = createMovementValidation();

  isGameOver(game: Game, players: Player[], moves: Move[]): boolean {
    return (
      this.checkCatchCondition(players) ||
      this.checkTimeoutCondition(game) ||
      this.checkNoMovesCondition(players)
    );
  }

  getWinner(game: Game, players: Player[], moves: Move[]): GameResult | null {
    if (this.checkCatchCondition(players)) {
      return "detectives_won";
    }

    if (this.checkTimeoutCondition(game)) {
      return "mrx_won";
    }

    if (this.checkNoMovesCondition(players)) {
      // If Mr X has no moves, detectives win
      const mrx = players.find((p) => p.role === "mrx");
      if (mrx && !this.movementValidation.canPlayerMove(mrx, players)) {
        return "detectives_won";
      }
      // If all detectives have no moves, Mr X wins
      const detectives = players.filter((p) => p.role === "detective");
      if (
        detectives.every(
          (d) => !this.movementValidation.canPlayerMove(d, players)
        )
      ) {
        return "mrx_won";
      }
    }

    return null;
  }

  getGameEndReason(
    game: Game,
    players: Player[],
    moves: Move[]
  ): string | null {
    if (this.checkCatchCondition(players)) {
      const mrx = players.find((p) => p.role === "mrx");
      const catchingDetective = players.find(
        (p) =>
          p.role === "detective" && p.currentStation === mrx?.currentStation
      );
      return `Mr X was caught by ${
        catchingDetective?.name || "a detective"
      } at station ${mrx?.currentStation}`;
    }

    if (this.checkTimeoutCondition(game)) {
      return "Game ended after 22 rounds - Mr X wins";
    }

    if (this.checkNoMovesCondition(players)) {
      const mrx = players.find((p) => p.role === "mrx");
      if (mrx && !this.movementValidation.canPlayerMove(mrx, players)) {
        return "Mr X has no legal moves available - Detectives win";
      }
      const detectives = players.filter((p) => p.role === "detective");
      if (
        detectives.every(
          (d) => !this.movementValidation.canPlayerMove(d, players)
        )
      ) {
        return "All detectives have no legal moves available - Mr X wins";
      }
    }

    return null;
  }

  checkCatchCondition(players: Player[]): boolean {
    const mrx = players.find((p) => p.role === "mrx");
    if (!mrx || !mrx.currentStation) {
      return false;
    }

    // Check if any detective is on the same station as Mr X
    return players.some(
      (player) =>
        player.role === "detective" &&
        player.currentStation === mrx.currentStation
    );
  }

  checkTimeoutCondition(game: Game): boolean {
    // Game ends after round 22 if Mr X hasn't been caught
    return game.currentRound > 22;
  }

  checkNoMovesCondition(players: Player[]): boolean {
    // Check if Mr X has no legal moves
    const mrx = players.find((p) => p.role === "mrx");
    if (mrx && !this.movementValidation.canPlayerMove(mrx, players)) {
      return true;
    }

    // Check if all detectives have no legal moves
    const detectives = players.filter((p) => p.role === "detective");
    if (
      detectives.length > 0 &&
      detectives.every(
        (d) => !this.movementValidation.canPlayerMove(d, players)
      )
    ) {
      return true;
    }

    return false;
  }

  // Additional helper methods for specific win conditions

  isMrXTrapped(players: Player[]): boolean {
    const mrx = players.find((p) => p.role === "mrx");
    if (!mrx) {
      return false;
    }

    return !this.movementValidation.canPlayerMove(mrx, players);
  }

  areAllDetectivesTrapped(players: Player[]): boolean {
    const detectives = players.filter((p) => p.role === "detective");
    if (detectives.length === 0) {
      return false;
    }

    return detectives.every(
      (d) => !this.movementValidation.canPlayerMove(d, players)
    );
  }

  getDistanceToMrX(detective: Player, mrx: Player): number {
    if (!detective.currentStation || !mrx.currentStation) {
      return Infinity;
    }

    // This is a simplified distance calculation
    // In a real implementation, you'd use pathfinding on the board graph
    return Math.abs(detective.currentStation - mrx.currentStation);
  }

  getClosestDetectiveToMrX(players: Player[]): Player | null {
    const mrx = players.find((p) => p.role === "mrx");
    if (!mrx || !mrx.currentStation) {
      return null;
    }

    const detectives = players.filter((p) => p.role === "detective");
    let closestDetective: Player | null = null;
    let minDistance = Infinity;

    for (const detective of detectives) {
      const distance = this.getDistanceToMrX(detective, mrx);
      if (distance < minDistance) {
        minDistance = distance;
        closestDetective = detective;
      }
    }

    return closestDetective;
  }
}

export function createWinCondition(): WinCondition {
  return new WinConditionImpl();
}
