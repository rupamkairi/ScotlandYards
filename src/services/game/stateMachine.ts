import { gameResultEnum, gameStatusEnum } from "../../db/schema";
import database from "../database";

export type GameStatus = (typeof gameStatusEnum)[number];
export type GameResult = (typeof gameResultEnum)[number];

export type GameStateTransition = {
  from: GameStatus;
  to: GameStatus;
  reason: string;
  timestamp: string;
};

export type GameStateMachine = {
  currentState: GameStatus;
  canTransitionTo: (targetState: GameStatus) => boolean;
  transitionTo: (targetState: GameStatus, reason?: string) => Promise<void>;
  getHistory: () => GameStateTransition[];
};

class GameStateMachineImpl implements GameStateMachine {
  public currentState: GameStatus;
  private gameId: number;
  private transitionHistory: GameStateTransition[] = [];

  constructor(gameId: number, initialState: GameStatus = "setup") {
    this.gameId = gameId;
    this.currentState = initialState;
  }

  canTransitionTo(targetState: GameStatus): boolean {
    const validTransitions: Record<GameStatus, GameStatus[]> = {
      setup: ["in_progress", "finished"],
      in_progress: ["finished"],
      finished: [], // Terminal state
    };

    return validTransitions[this.currentState].includes(targetState);
  }

  async transitionTo(targetState: GameStatus, reason?: string): Promise<void> {
    if (!this.canTransitionTo(targetState)) {
      throw new Error(
        `Invalid state transition from ${this.currentState} to ${targetState}`
      );
    }

    const transition: GameStateTransition = {
      from: this.currentState,
      to: targetState,
      reason:
        reason ||
        `State transition from ${this.currentState} to ${targetState}`,
      timestamp: new Date().toISOString(),
    };

    // Update database
    await database.updateGameStatus(this.gameId, targetState);

    // Log state change
    await this.logStateChange(transition);

    // Update internal state
    this.currentState = targetState;
    this.transitionHistory.push(transition);
  }

  private async logStateChange(transition: GameStateTransition): Promise<void> {
    // This would log to the game_events table
    // For now, we'll just console.log
    console.log(`Game ${this.gameId} state change:`, transition);
  }

  getHistory(): GameStateTransition[] {
    return [...this.transitionHistory];
  }
}

export function createGameStateMachine(
  gameId: number,
  initialState?: GameStatus
): GameStateMachine {
  return new GameStateMachineImpl(gameId, initialState);
}
