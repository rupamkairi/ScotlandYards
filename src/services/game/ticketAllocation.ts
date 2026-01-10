import { transportTypeEnum } from "../../db/schema";
import { Player } from "../../types";

export type TransportType = (typeof transportTypeEnum)[number];

export type TicketAllocation = {
  taxi: number;
  bus: number;
  underground: number;
  black: number;
  double: number;
};

export type TicketAllocationSystem = {
  getInitialTickets: (
    role: "mrx" | "detective",
    isBobby?: boolean
  ) => TicketAllocation;
  allocateTicketsToPlayer: (
    player: Player,
    customAllocation?: Partial<TicketAllocation>
  ) => TicketAllocation;
  validateTicketAllocation: (allocation: TicketAllocation) => boolean;
  getTicketAllocationSummary: (players: Player[]) => TicketSummary;
};

export type TicketSummary = {
  totalMrXTickets: TicketAllocation;
  totalDetectiveTickets: TicketAllocation;
  averageDetectiveTickets: TicketAllocation;
};

class TicketAllocationSystemImpl implements TicketAllocationSystem {
  // Standard ticket allocations per Scotland Yard rules
  private readonly MRX_INITIAL_TICKETS: TicketAllocation = {
    taxi: 4,
    bus: 3,
    underground: 3,
    black: 5,
    double: 2,
  };

  private readonly DETECTIVE_INITIAL_TICKETS: TicketAllocation = {
    taxi: 11,
    bus: 8,
    underground: 4,
    black: 0,
    double: 0,
  };

  private readonly BOBBY_INITIAL_TICKETS: TicketAllocation = {
    taxi: 0,
    bus: 0,
    underground: 0,
    black: 0,
    double: 0,
  };

  getInitialTickets(
    role: "mrx" | "detective",
    isBobby: boolean = false
  ): TicketAllocation {
    if (isBobby) {
      return { ...this.BOBBY_INITIAL_TICKETS };
    }

    if (role === "mrx") {
      return { ...this.MRX_INITIAL_TICKETS };
    }

    return { ...this.DETECTIVE_INITIAL_TICKETS };
  }

  allocateTicketsToPlayer(
    player: Player,
    customAllocation?: Partial<TicketAllocation>
  ): TicketAllocation {
    const baseAllocation = this.getInitialTickets(player.role, player.isBobby);
    const finalAllocation = { ...baseAllocation, ...customAllocation };

    // Validate the final allocation
    if (!this.validateTicketAllocation(finalAllocation)) {
      throw new Error("Invalid ticket allocation");
    }

    return finalAllocation;
  }

  validateTicketAllocation(allocation: TicketAllocation): boolean {
    // Check that all values are non-negative integers
    for (const [ticketType, count] of Object.entries(allocation)) {
      if (!Number.isInteger(count) || count < 0) {
        console.error(`Invalid ticket count for ${ticketType}: ${count}`);
        return false;
      }
    }

    // Additional validation rules can be added here
    // For example, detectives shouldn't have black or double tickets
    // (but this might be allowed for custom game variants)

    return true;
  }

  getTicketAllocationSummary(players: Player[]): TicketSummary {
    const mrxPlayers = players.filter((p) => p.role === "mrx");
    const detectivePlayers = players.filter(
      (p) => p.role === "detective" && !p.isBobby
    );

    const totalMrXTickets: TicketAllocation = {
      taxi: 0,
      bus: 0,
      underground: 0,
      black: 0,
      double: 0,
    };

    const totalDetectiveTickets: TicketAllocation = {
      taxi: 0,
      bus: 0,
      underground: 0,
      black: 0,
      double: 0,
    };

    // Sum up Mr X tickets
    for (const mrx of mrxPlayers) {
      totalMrXTickets.taxi += mrx.taxiTickets;
      totalMrXTickets.bus += mrx.busTickets;
      totalMrXTickets.underground += mrx.undergroundTickets;
      totalMrXTickets.black += mrx.blackTickets;
      totalMrXTickets.double += mrx.doubleTickets;
    }

    // Sum up detective tickets
    for (const detective of detectivePlayers) {
      totalDetectiveTickets.taxi += detective.taxiTickets;
      totalDetectiveTickets.bus += detective.busTickets;
      totalDetectiveTickets.underground += detective.undergroundTickets;
      totalDetectiveTickets.black += detective.blackTickets;
      totalDetectiveTickets.double += detective.doubleTickets;
    }

    // Calculate average detective tickets
    const detectiveCount = detectivePlayers.length;
    const averageDetectiveTickets: TicketAllocation = {
      taxi:
        detectiveCount > 0
          ? Math.round(totalDetectiveTickets.taxi / detectiveCount)
          : 0,
      bus:
        detectiveCount > 0
          ? Math.round(totalDetectiveTickets.bus / detectiveCount)
          : 0,
      underground:
        detectiveCount > 0
          ? Math.round(totalDetectiveTickets.underground / detectiveCount)
          : 0,
      black:
        detectiveCount > 0
          ? Math.round(totalDetectiveTickets.black / detectiveCount)
          : 0,
      double:
        detectiveCount > 0
          ? Math.round(totalDetectiveTickets.double / detectiveCount)
          : 0,
    };

    return {
      totalMrXTickets,
      totalDetectiveTickets,
      averageDetectiveTickets,
    };
  }

  // Helper methods for specific ticket operations

  canAffordMove(player: Player, ticketType: TransportType): boolean {
    if (player.isBobby) {
      return true; // Bobby players don't need tickets
    }

    switch (ticketType) {
      case "taxi":
        return player.taxiTickets > 0;
      case "bus":
        return player.busTickets > 0;
      case "underground":
        return player.undergroundTickets > 0;
      case "black":
        return player.blackTickets > 0;
      case "double":
        return player.doubleTickets > 0;
      default:
        return false;
    }
  }

  getTicketCount(player: Player, ticketType: TransportType): number {
    if (player.isBobby) {
      return Infinity; // Bobby players have unlimited movement
    }

    switch (ticketType) {
      case "taxi":
        return player.taxiTickets;
      case "bus":
        return player.busTickets;
      case "underground":
        return player.undergroundTickets;
      case "black":
        return player.blackTickets;
      case "double":
        return player.doubleTickets;
      default:
        return 0;
    }
  }

  getTotalTickets(player: Player): number {
    if (player.isBobby) {
      return Infinity;
    }

    return (
      player.taxiTickets +
      player.busTickets +
      player.undergroundTickets +
      player.blackTickets +
      player.doubleTickets
    );
  }

  hasAnyTickets(player: Player): boolean {
    if (player.isBobby) {
      return true;
    }

    return (
      player.taxiTickets > 0 ||
      player.busTickets > 0 ||
      player.undergroundTickets > 0 ||
      player.blackTickets > 0 ||
      player.doubleTickets > 0
    );
  }
}

export function createTicketAllocationSystem(): TicketAllocationSystem {
  return new TicketAllocationSystemImpl();
}
