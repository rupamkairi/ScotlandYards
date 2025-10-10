import { create } from "zustand";
import type { PlayerRole, TicketType } from "./game.store";
import { useGameStore } from "./game.store";

// ============================================
// TYPES & INTERFACES
// ============================================

export interface Move {
  id: string;
  playerId: string;
  playerName: string;
  role: PlayerRole;
  round: number;
  fromStation: number | null; // null for first move
  toStation: number;
  ticketUsed: TicketType;
  timestamp: number;
  isVisible: boolean; // For Mr. X: only visible on reveal rounds
}

// ============================================
// STORE STATE & ACTIONS
// ============================================

interface MovesState {
  // State
  moves: Move[];
  revealRounds: readonly number[];

  // Actions
  logMove: (
    playerId: string,
    playerName: string,
    role: PlayerRole,
    toStation: number,
    ticketType: TicketType,
    round: number,
    fromStation?: number | null
  ) => string | null;
  getPlayerMoves: (playerId: string) => Move[];
  getCurrentRoundMoves: (round: number) => Move[];
  getMrXVisibleMoves: () => Move[];
  getFullMrXLog: () => Move[];
  getLastMrXRevealedPosition: () => number | null;
  getMrXLastKnownStation: () => number | null;
  clearLog: () => void;
  deleteMoveById: (moveId: string) => boolean;
  getLastMoveByPlayer: (playerId: string) => Move | null;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

const generateMoveId = (): string => {
  return `move_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

const isRevealRound = (
  round: number,
  revealRounds: readonly number[]
): boolean => {
  return revealRounds.includes(round);
};

// ============================================
// STORE IMPLEMENTATION
// ============================================

export const useMovesStore = create<MovesState>()((set, get) => ({
  // Initial State
  moves: [],
  revealRounds: [3, 8, 13, 18, 24] as const,

  // Log a move (universal for both detectives and Mr. X)
  logMove: (
    playerId: string,
    playerName: string,
    role: PlayerRole,
    toStation: number,
    ticketType: TicketType,
    round: number,
    fromStation: number | null = null
  ): string | null => {
    // Edge case: Validate inputs
    if (!playerId || !playerName || !role) {
      console.error("Cannot log move: Missing required player information");
      return null;
    }

    // Edge case: Validate station number
    if (toStation < 1 || toStation > 199) {
      console.error(
        `Cannot log move: Invalid station number ${toStation} (must be 1-199)`
      );
      return null;
    }

    // Edge case: Validate round
    if (round < 1 || round > 24) {
      console.error(`Cannot log move: Invalid round ${round} (must be 1-24)`);
      return null;
    }

    // Edge case: Validate ticket type
    const validTickets: TicketType[] = [
      "taxi",
      "bus",
      "underground",
      "black",
      "double",
    ];
    if (!validTickets.includes(ticketType)) {
      console.error(`Cannot log move: Invalid ticket type ${ticketType}`);
      return null;
    }

    // Edge case: Detectives can't use black or double tickets
    if (
      role === "detective" &&
      (ticketType === "black" || ticketType === "double")
    ) {
      console.error(
        "Cannot log move: Detectives cannot use black or double tickets"
      );
      return null;
    }

    const { revealRounds } = get();

    // Determine visibility - for Mr. X, check if move round is in reveal rounds and <= current mrXRound
    let isVisible: boolean;
    if (role === "detective") {
      isVisible = true; // Detective moves are always visible
    } else {
      // For Mr. X, get current mrXRound and check if this move should be visible
      const { mrXRound } = useGameStore.getState();
      isVisible = isRevealRound(round, revealRounds) && round <= mrXRound;
    }

    const moveId = generateMoveId();

    const newMove: Move = {
      id: moveId,
      playerId,
      playerName,
      role,
      round,
      fromStation,
      toStation,
      ticketUsed: ticketType,
      timestamp: Date.now(),
      isVisible,
    };

    set((state) => ({
      moves: [...state.moves, newMove],
    }));

    return moveId;
  },

  // Get all moves by a specific player
  getPlayerMoves: (playerId: string): Move[] => {
    const { moves } = get();

    // Edge case: Invalid player ID
    if (!playerId) {
      console.error("Cannot get player moves: Invalid player ID");
      return [];
    }

    return moves.filter((move) => move.playerId === playerId);
  },

  // Get all moves in a specific round
  getCurrentRoundMoves: (round: number): Move[] => {
    const { moves } = get();

    // Edge case: Invalid round
    if (round < 1 || round > 24) {
      console.error(`Cannot get round moves: Invalid round ${round}`);
      return [];
    }

    return moves.filter((move) => move.round === round);
  },

  // Get only Mr. X's visible moves (for detective view)
  getMrXVisibleMoves: (): Move[] => {
    const { moves, revealRounds } = get();

    return moves.filter((move) => {
      if (move.role !== "mrX") return false;
      
      // Get current Mr. X round from game store for visibility check
      const { mrXRound } = useGameStore.getState();
      
      // Mr. X moves are visible if they are in reveal rounds up to current mrXRound
      return isRevealRound(move.round, revealRounds) && move.round <= mrXRound;
    });
  },

  // Get all Mr. X moves (for Mr. X authenticated view)
  getFullMrXLog: (): Move[] => {
    const { moves } = get();

    return moves.filter((move) => move.role === "mrX");
  },

  // Get Mr. X's last revealed position
  getLastMrXRevealedPosition: (): number | null => {
    const visibleMoves = get().getMrXVisibleMoves();
    
    if (visibleMoves.length === 0) {
      return null;
    }
    
    // Return the most recent visible move's toStation
    const lastVisibleMove = visibleMoves[visibleMoves.length - 1];
    return lastVisibleMove.toStation;
  },

  // Get Mr. X's current station (from latest move, visible or not)
  getMrXLastKnownStation: (): number | null => {
    const mrXMoves = get().getFullMrXLog();

    // Edge case: No moves yet
    if (mrXMoves.length === 0) return null;

    const lastMove = mrXMoves[mrXMoves.length - 1];
    return lastMove.toStation;
  },

  // Clear all moves
  clearLog: () => {
    set({ moves: [] });
  },

  // Delete a specific move by ID
  deleteMoveById: (moveId: string): boolean => {
    const { moves } = get();

    // Edge case: Invalid move ID
    if (!moveId) {
      console.error("Cannot delete move: Invalid move ID");
      return false;
    }

    const moveExists = moves.some((move) => move.id === moveId);

    // Edge case: Move not found
    if (!moveExists) {
      console.error(`Cannot delete move: Move ${moveId} not found`);
      return false;
    }

    set({
      moves: moves.filter((move) => move.id !== moveId),
    });

    return true;
  },

  // Get last move by a player
  getLastMoveByPlayer: (playerId: string): Move | null => {
    const playerMoves = get().getPlayerMoves(playerId);

    // Edge case: No moves found
    if (playerMoves.length === 0) return null;

    return playerMoves[playerMoves.length - 1];
  },
}));
