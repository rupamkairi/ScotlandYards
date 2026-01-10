import { transportTypeEnum } from "../../db/schema";
import { Player } from "../../types";

export type TransportType = (typeof transportTypeEnum)[number];

export type Revelation = {
  id: number;
  gameId: number;
  round: number;
  station: number;
  revelationType: "forced" | "voluntary";
  createdAt: string;
};

export type RevelationSystem = {
  getForcedRevelationRounds: () => number[];
  shouldForceRevelation: (round: number) => boolean;
  createRevelation: (
    gameId: number,
    round: number,
    station: number,
    type: "forced" | "voluntary"
  ) => Promise<void>;
  getRevelations: (gameId: number) => Promise<Revelation[]>;
  getRevelationForRound: (
    gameId: number,
    round: number
  ) => Promise<Revelation | null>;
  isRevelationRound: (round: number) => boolean;
  canVoluntaryReveal: (player: Player, currentRound: number) => boolean;
};

class RevelationSystemImpl implements RevelationSystem {
  private readonly FORCED_REVELATION_ROUNDS = [3, 8, 13, 18, 22];

  getForcedRevelationRounds(): number[] {
    return [...this.FORCED_REVELATION_ROUNDS];
  }

  shouldForceRevelation(round: number): boolean {
    return this.FORCED_REVELATION_ROUNDS.includes(round);
  }

  isRevelationRound(round: number): boolean {
    return this.shouldForceRevelation(round);
  }

  async createRevelation(
    gameId: number,
    round: number,
    station: number,
    type: "forced" | "voluntary"
  ): Promise<void> {
    // This would insert into the revelations table
    // For now, we'll just log it
    console.log(
      `Creating revelation: Game ${gameId}, Round ${round}, Station ${station}, Type ${type}`
    );

    // In a real implementation, this would use the database service
    // await database.createRevelation({ gameId, round, station, revelationType: type });
  }

  async getRevelations(gameId: number): Promise<Revelation[]> {
    // This would fetch from the revelations table
    // For now, return empty array
    console.log(`Getting revelations for game ${gameId}`);
    return [];
  }

  async getRevelationForRound(
    gameId: number,
    round: number
  ): Promise<Revelation | null> {
    const revelations = await this.getRevelations(gameId);
    return revelations.find((r) => r.round === round) || null;
  }

  canVoluntaryReveal(player: Player, currentRound: number): boolean {
    // Only Mr X can voluntarily reveal
    if (player.role !== "mrx") {
      return false;
    }

    // Cannot voluntarily reveal on forced revelation rounds
    if (this.shouldForceRevelation(currentRound)) {
      return false;
    }

    // Cannot voluntarily reveal in the first round
    if (currentRound <= 1) {
      return false;
    }

    // Cannot voluntarily reveal if already revealed this round
    // This would need to be checked against existing revelations

    return true;
  }

  // Helper method to check if a move should be revealed
  shouldRevealMove(
    player: Player,
    round: number,
    isDoubleMove: boolean
  ): boolean {
    // Only Mr X moves can be revealed
    if (player.role !== "mrx") {
      return false;
    }

    // Always reveal on forced revelation rounds
    if (this.shouldForceRevelation(round)) {
      return true;
    }

    // Don't reveal the second part of a double move on forced rounds
    // (only reveal the first move)
    if (isDoubleMove && this.shouldForceRevelation(round)) {
      return false;
    }

    return false;
  }

  // Get the next revelation round
  getNextRevelationRound(currentRound: number): number | null {
    const nextRound = this.FORCED_REVELATION_ROUNDS.find(
      (round) => round > currentRound
    );
    return nextRound || null;
  }

  // Get rounds until next revelation
  getRoundsUntilNextRevelation(currentRound: number): number {
    const nextRound = this.getNextRevelationRound(currentRound);
    if (!nextRound) {
      return Infinity;
    }
    return nextRound - currentRound;
  }
}

export function createRevelationSystem(): RevelationSystem {
  return new RevelationSystemImpl();
}
