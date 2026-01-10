import { transportTypeEnum } from "../../db/schema";
import { Player } from "../../types";
import { BoardTransportType } from "../../types/board";
import { getConnectedStations, isValidMove } from "../../utils/boardValidation";

export type TransportType = (typeof transportTypeEnum)[number];

export type MovementValidation = {
  validateMove: (
    player: Player,
    fromStation: number,
    toStation: number,
    transportType: TransportType,
    allPlayers: Player[]
  ) => MovementResult;
  canPlayerMove: (player: Player, allPlayers: Player[]) => boolean;
  getAvailableMoves: (player: Player, allPlayers: Player[]) => AvailableMove[];
};

export type MovementResult = {
  isValid: boolean;
  reason?: string;
  requiresTicket?: TransportType;
};

export type AvailableMove = {
  toStation: number;
  transportType: TransportType;
  requiresTicket: boolean;
};

class MovementValidationImpl implements MovementValidation {
  validateMove(
    player: Player,
    fromStation: number,
    toStation: number,
    transportType: TransportType,
    allPlayers: Player[]
  ): MovementResult {
    // Check if player has a current station
    if (!player.currentStation || player.currentStation !== fromStation) {
      return {
        isValid: false,
        reason: "Player is not at the specified from station",
      };
    }

    // Check if move is valid on the board
    const boardValidation = isValidMove(
      fromStation,
      toStation,
      transportType as BoardTransportType
    );
    if (!boardValidation.isValid) {
      return {
        isValid: false,
        reason:
          boardValidation.reason || "Invalid move for the given transport type",
      };
    }

    // Check station occupancy rules
    const occupancyCheck = this.checkStationOccupancy(
      toStation,
      player,
      allPlayers
    );
    if (!occupancyCheck.isValid) {
      return occupancyCheck;
    }

    // Check ticket availability (except for Bobby players)
    if (!player.isBobby) {
      const ticketCheck = this.checkTicketAvailability(player, transportType);
      if (!ticketCheck.isValid) {
        return ticketCheck;
      }
    }

    return {
      isValid: true,
      requiresTicket: !player.isBobby ? transportType : undefined,
    };
  }

  canPlayerMove(player: Player, allPlayers: Player[]): boolean {
    if (!player.currentStation) {
      return false; // Player hasn't been placed on the board yet
    }

    const availableMoves = this.getAvailableMoves(player, allPlayers);
    return availableMoves.length > 0;
  }

  getAvailableMoves(player: Player, allPlayers: Player[]): AvailableMove[] {
    if (!player.currentStation) {
      return [];
    }

    const moves: AvailableMove[] = [];
    const allTransportTypes: BoardTransportType[] = [
      "taxi",
      "bus",
      "underground",
      "water",
    ];

    for (const transportType of allTransportTypes) {
      const connectedStations = getConnectedStations(
        player.currentStation,
        transportType
      );

      for (const toStation of connectedStations) {
        // Check each transport type available for this connection
        // Skip water transport for regular moves (only for black tickets)
        if (transportType === "water") {
          if (player.role === "mrx" && player.blackTickets > 0) {
            moves.push({
              toStation,
              transportType: "black" as TransportType,
              requiresTicket: !player.isBobby,
            });
          }
          continue;
        }

        // Check ticket availability (except for Bobby players)
        if (!player.isBobby) {
          const hasTicket = this.hasTicket(
            player,
            transportType as TransportType
          );
          if (!hasTicket) {
            continue; // Skip if player doesn't have this ticket
          }
        }

        moves.push({
          toStation,
          transportType: transportType as TransportType,
          requiresTicket: !player.isBobby,
        });
      }
    }

    return moves;
  }

  private checkStationOccupancy(
    stationId: number,
    movingPlayer: Player,
    allPlayers: Player[]
  ): MovementResult {
    // Mr X can move to any station (even occupied by detectives - that's how they win)
    if (movingPlayer.role === "mrx") {
      return { isValid: true };
    }

    // Detectives cannot move to stations occupied by other detectives
    const isOccupied = this.isStationOccupiedByDetective(
      stationId,
      movingPlayer,
      allPlayers
    );
    if (isOccupied) {
      return {
        isValid: false,
        reason: "Station is occupied by another detective",
      };
    }

    return { isValid: true };
  }

  private isStationOccupiedByDetective(
    stationId: number,
    movingPlayer: Player,
    allPlayers: Player[]
  ): boolean {
    return allPlayers.some(
      (player) =>
        player.id !== movingPlayer.id && // Not the moving player
        player.role === "detective" && // Must be a detective
        player.currentStation === stationId // Is at the target station
    );
  }

  private checkTicketAvailability(
    player: Player,
    transportType: TransportType
  ): MovementResult {
    if (player.isBobby) {
      return { isValid: true }; // Bobby players don't need tickets
    }

    const hasTicket = this.hasTicket(player, transportType);
    if (!hasTicket) {
      return {
        isValid: false,
        reason: `Player does not have a ${transportType} ticket`,
      };
    }

    return { isValid: true };
  }

  private hasTicket(player: Player, transportType: TransportType): boolean {
    switch (transportType) {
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
}

export function createMovementValidation(): MovementValidation {
  return new MovementValidationImpl();
}
