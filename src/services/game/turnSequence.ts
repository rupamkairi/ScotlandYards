import { Game, Player } from "../../types";

export type TurnInfo = {
  round: number;
  turn: number; // 0 = Mr X, 1-5 = Detectives
  playerId?: number;
  isMrXTurn: boolean;
  isDoubleMove: boolean;
};

export type TurnSequence = {
  getCurrentTurn: (game: Game) => TurnInfo;
  getNextTurn: (currentTurn: TurnInfo, players: Player[]) => TurnInfo;
  isMrXDoubleMoveRound: (round: number) => boolean;
  getDetectiveTurnOrder: (players: Player[]) => Player[];
  shouldProgressToNextRound: (
    currentTurn: TurnInfo,
    players: Player[]
  ) => boolean;
};

class TurnSequenceImpl implements TurnSequence {
  // Mr X gets double moves in rounds 2, 4, 7, 10, 13, 16, 19, 22
  private readonly DOUBLE_MOVE_ROUNDS = [2, 4, 7, 10, 13, 16, 19, 22];

  getCurrentTurn(game: Game): TurnInfo {
    return {
      round: game.currentRound,
      turn: game.currentTurn,
      isMrXTurn: game.currentTurn === 0,
      isDoubleMove: this.isMrXDoubleMoveRound(game.currentRound),
    };
  }

  getNextTurn(currentTurn: TurnInfo, players: Player[]): TurnInfo {
    const detectives = this.getDetectiveTurnOrder(players);

    // If it's Mr X's turn
    if (currentTurn.isMrXTurn) {
      // Check if this is a double move round and Mr X hasn't used their double move yet
      if (
        this.isMrXDoubleMoveRound(currentTurn.round) &&
        !currentTurn.isDoubleMove
      ) {
        // Mr X gets another turn in the same round
        return {
          ...currentTurn,
          isDoubleMove: true,
        };
      } else {
        // Move to first detective
        return {
          round: currentTurn.round,
          turn: 1,
          playerId: detectives[0]?.id,
          isMrXTurn: false,
          isDoubleMove: false,
        };
      }
    }

    // If it's a detective's turn
    const currentDetectiveIndex = currentTurn.turn - 1;
    const nextDetectiveIndex = currentDetectiveIndex + 1;

    if (nextDetectiveIndex < detectives.length) {
      // Next detective in the same round
      return {
        round: currentTurn.round,
        turn: nextDetectiveIndex + 1,
        playerId: detectives[nextDetectiveIndex]?.id,
        isMrXTurn: false,
        isDoubleMove: false,
      };
    } else {
      // All detectives have moved, go to next round with Mr X
      return {
        round: currentTurn.round + 1,
        turn: 0,
        isMrXTurn: true,
        isDoubleMove: false,
      };
    }
  }

  isMrXDoubleMoveRound(round: number): boolean {
    return this.DOUBLE_MOVE_ROUNDS.includes(round);
  }

  getDetectiveTurnOrder(players: Player[]): Player[] {
    return players
      .filter((player) => player.role === "detective" && !player.isBobby)
      .sort((a, b) => a.id - b.id); // Sort by ID for consistent order
  }

  shouldProgressToNextRound(currentTurn: TurnInfo, players: Player[]): boolean {
    // Progress to next round if:
    // 1. It's the last detective's turn, OR
    // 2. It's Mr X's turn and it's not a double move round (or double move already used)

    if (currentTurn.isMrXTurn) {
      // If it's Mr X's turn and either not a double move round or double move is complete
      return (
        !this.isMrXDoubleMoveRound(currentTurn.round) ||
        currentTurn.isDoubleMove
      );
    } else {
      // If it's the last detective's turn
      const detectives = this.getDetectiveTurnOrder(players);
      return currentTurn.turn >= detectives.length;
    }
  }
}

export function createTurnSequence(): TurnSequence {
  return new TurnSequenceImpl();
}
