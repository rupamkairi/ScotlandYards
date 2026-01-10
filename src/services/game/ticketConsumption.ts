import { Move, Player } from "../../types";
import database from "../database";
import { TicketAllocation, TransportType } from "./ticketAllocation";

export type TicketConsumption = {
  consumeTicketForMove: (
    player: Player,
    move: Omit<Move, "id" | "createdAt">
  ) => Promise<void>;
  refundTicketForMove: (
    player: Player,
    move: Omit<Move, "id" | "createdAt">
  ) => Promise<void>;
  transferDetectiveTicketsToMrX: (
    detective: Player,
    mrx: Player,
    ticketType: TransportType
  ) => Promise<void>;
  canConsumeTicket: (
    player: Player,
    ticketType: TransportType,
    isDoubleMove?: boolean
  ) => boolean;
  getTicketConsumptionPreview: (
    player: Player,
    moves: Omit<Move, "id" | "createdAt">[]
  ) => TicketAllocation;
  handleDoubleMoveTicketConsumption: (
    player: Player,
    firstMove: Omit<Move, "id" | "createdAt">,
    secondMove: Omit<Move, "id" | "createdAt">
  ) => Promise<void>;
};

class TicketConsumptionImpl implements TicketConsumption {
  async consumeTicketForMove(
    player: Player,
    move: Omit<Move, "id" | "createdAt">
  ): Promise<void> {
    // Bobby players don't consume tickets
    if (player.isBobby) {
      return;
    }

    const ticketType = move.ticketType;

    // Handle double move ticket consumption
    if (ticketType === "double") {
      await this.handleDoubleMoveTicket(player, move);
      return;
    }

    // Regular ticket consumption
    const updatedTickets = this.deductTicket(player, ticketType);
    await database.updatePlayerTickets(player.id, updatedTickets);
  }

  async refundTicketForMove(
    player: Player,
    move: Omit<Move, "id" | "createdAt">
  ): Promise<void> {
    // Bobby players don't use tickets, so no refund needed
    if (player.isBobby) {
      return;
    }

    const ticketType = move.ticketType;

    // Don't refund double moves (complex logic)
    if (ticketType === "double") {
      console.warn("Cannot refund double move tickets automatically");
      return;
    }

    // Refund the ticket
    const updatedTickets = this.addTicket(player, ticketType);
    await database.updatePlayerTickets(player.id, updatedTickets);
  }

  async transferDetectiveTicketsToMrX(
    detective: Player,
    mrx: Player,
    ticketType: TransportType
  ): Promise<void> {
    if (detective.isBobby) {
      console.warn("Bobby players don't have tickets to transfer");
      return;
    }

    // Deduct ticket from detective
    const updatedDetectiveTickets = this.deductTicket(detective, ticketType);
    await database.updatePlayerTickets(detective.id, updatedDetectiveTickets);

    // Add ticket to Mr X
    const updatedMrXTickets = this.addTicket(mrx, ticketType);
    await database.updatePlayerTickets(mrx.id, updatedMrXTickets);

    console.log(
      `Transferred ${ticketType} ticket from ${detective.name} to Mr X`
    );
  }

  canConsumeTicket(
    player: Player,
    ticketType: TransportType,
    isDoubleMove: boolean = false
  ): boolean {
    // Bobby players can always move
    if (player.isBobby) {
      return true;
    }

    // Check if player has the required ticket
    switch (ticketType) {
      case "taxi":
        return player.taxiTickets > (isDoubleMove ? 2 : 1);
      case "bus":
        return player.busTickets > (isDoubleMove ? 2 : 1);
      case "underground":
        return player.undergroundTickets > (isDoubleMove ? 2 : 1);
      case "black":
        return player.blackTickets > (isDoubleMove ? 2 : 1);
      case "double":
        return player.doubleTickets > 0;
      default:
        return false;
    }
  }

  getTicketConsumptionPreview(
    player: Player,
    moves: Omit<Move, "id" | "createdAt">[]
  ): TicketAllocation {
    const startingTickets: TicketAllocation = {
      taxi: player.taxiTickets,
      bus: player.busTickets,
      underground: player.undergroundTickets,
      black: player.blackTickets,
      double: player.doubleTickets,
    };

    let remainingTickets = { ...startingTickets };

    for (const move of moves) {
      if (player.isBobby) {
        continue; // Bobby players don't consume tickets
      }

      const ticketType = move.ticketType;

      if (ticketType === "double") {
        // Double moves consume the double ticket and the actual transport tickets
        remainingTickets.double -= 1;
        // Note: This is a simplified preview - actual double move logic is more complex
        continue;
      }

      remainingTickets = this.deductTicketFromAllocation(
        remainingTickets,
        ticketType
      );
    }

    return {
      taxi: Math.max(0, startingTickets.taxi - remainingTickets.taxi),
      bus: Math.max(0, startingTickets.bus - remainingTickets.bus),
      underground: Math.max(
        0,
        startingTickets.underground - remainingTickets.underground
      ),
      black: Math.max(0, startingTickets.black - remainingTickets.black),
      double: Math.max(0, startingTickets.double - remainingTickets.double),
    };
  }

  async handleDoubleMoveTicketConsumption(
    player: Player,
    firstMove: Omit<Move, "id" | "createdAt">,
    secondMove: Omit<Move, "id" | "createdAt">
  ): Promise<void> {
    if (player.isBobby) {
      return; // Bobby players don't use tickets
    }

    // Consume the double ticket
    const updatedTickets = this.deductTicket(player, "double");

    // Consume tickets for both moves
    const finalTickets = this.deductTicketFromAllocation(
      updatedTickets,
      firstMove.ticketType
    );
    const finalTickets2 = this.deductTicketFromAllocation(
      finalTickets,
      secondMove.ticketType
    );

    await database.updatePlayerTickets(player.id, finalTickets2);
  }

  // Private helper methods

  private async handleDoubleMoveTicket(
    player: Player,
    move: Omit<Move, "id" | "createdAt">
  ): Promise<void> {
    // For double moves, we need to consume the double ticket
    // and the actual transport tickets for both moves
    // This is a simplified version - the full implementation would need
    // to handle the actual double move sequence

    const updatedTickets = this.deductTicket(player, "double");
    await database.updatePlayerTickets(player.id, updatedTickets);
  }

  private deductTicket(
    player: Player,
    ticketType: TransportType
  ): TicketAllocation {
    const tickets: TicketAllocation = {
      taxi: player.taxiTickets,
      bus: player.busTickets,
      underground: player.undergroundTickets,
      black: player.blackTickets,
      double: player.doubleTickets,
    };

    return this.deductTicketFromAllocation(tickets, ticketType);
  }

  private deductTicketFromAllocation(
    tickets: TicketAllocation,
    ticketType: TransportType
  ): TicketAllocation {
    const updatedTickets = { ...tickets };

    switch (ticketType) {
      case "taxi":
        updatedTickets.taxi = Math.max(0, tickets.taxi - 1);
        break;
      case "bus":
        updatedTickets.bus = Math.max(0, tickets.bus - 1);
        break;
      case "underground":
        updatedTickets.underground = Math.max(0, tickets.underground - 1);
        break;
      case "black":
        updatedTickets.black = Math.max(0, tickets.black - 1);
        break;
      case "double":
        updatedTickets.double = Math.max(0, tickets.double - 1);
        break;
    }

    return updatedTickets;
  }

  private addTicket(
    player: Player,
    ticketType: TransportType
  ): TicketAllocation {
    const tickets: TicketAllocation = {
      taxi: player.taxiTickets,
      bus: player.busTickets,
      underground: player.undergroundTickets,
      black: player.blackTickets,
      double: player.doubleTickets,
    };

    const updatedTickets = { ...tickets };

    switch (ticketType) {
      case "taxi":
        updatedTickets.taxi += 1;
        break;
      case "bus":
        updatedTickets.bus += 1;
        break;
      case "underground":
        updatedTickets.underground += 1;
        break;
      case "black":
        updatedTickets.black += 1;
        break;
      case "double":
        updatedTickets.double += 1;
        break;
    }

    return updatedTickets;
  }

  // Additional helper methods

  getTicketWarning(player: Player): string[] {
    const warnings: string[] = [];

    if (player.isBobby) {
      return warnings; // Bobby players don't need tickets
    }

    if (player.taxiTickets <= 1) {
      warnings.push("Low on taxi tickets");
    }
    if (player.busTickets <= 1) {
      warnings.push("Low on bus tickets");
    }
    if (player.undergroundTickets <= 1) {
      warnings.push("Low on underground tickets");
    }
    if (player.blackTickets <= 1 && player.role === "mrx") {
      warnings.push("Low on black tickets");
    }
    if (player.doubleTickets <= 1 && player.role === "mrx") {
      warnings.push("Low on double move tickets");
    }

    return warnings;
  }

  isCriticallyLowOnTickets(player: Player): boolean {
    if (player.isBobby) {
      return false;
    }

    const totalTickets =
      player.taxiTickets +
      player.busTickets +
      player.undergroundTickets +
      player.blackTickets +
      player.doubleTickets;

    return totalTickets <= 2;
  }
}

export function createTicketConsumption(): TicketConsumption {
  return new TicketConsumptionImpl();
}
