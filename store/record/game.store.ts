import { create } from "zustand";

// ============================================
// TYPES & INTERFACES
// ============================================

export type PlayerRole = "mrX" | "detective";
export type TicketType = "taxi" | "bus" | "underground" | "black" | "double";
export type GameStatus = "setup" | "active" | "finished";

export interface TicketInventory {
  taxi: number;
  bus: number;
  underground: number;
  black: number;
  double: number;
}

export interface Detective {
  id: string;
  name: string;
  role: "detective";
  color: string;
  startStation: number;
  tickets: TicketInventory;
}

export interface MrX {
  id: string;
  name: string;
  role: "mrX";
  startStation: number;
  tickets: TicketInventory;
}

export type Player = Detective | MrX;

export interface DetectiveSetup {
  name: string;
  color: string;
  startStation: number;
}

export interface MrXSetup {
  name: string;
  startStation: number;
}

// ============================================
// STORE STATE & ACTIONS
// ============================================

interface GameState {
  // State
  detectives: Detective[];
  mrX: MrX | null;
  mrXRound: number; // New round counter for Mr. X
  currentRound: number;
  currentPlayerId: string | null;
  gameStatus: GameStatus;
  turnOrder: string[];
  winner: "detectives" | "mrX" | null;

  // Actions
  setupGame: (detectivesSetup: DetectiveSetup[], mrXSetup: MrXSetup) => void;
  startGame: () => void;
  nextTurn: () => void;
  useTicket: (playerId: string, ticketType: TicketType) => boolean;
  transferTicketToMrX: (ticketType: TicketType) => void;
  endGame: (winner: "detectives" | "mrX") => void;
  resetAll: () => void;
  getPlayerById: (playerId: string) => Player | null;
  getCurrentPlayer: () => Player | null;
  canPlayerMove: (playerId: string) => boolean;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

const createDetectiveTickets = (): TicketInventory => ({
  taxi: 10,
  bus: 8,
  underground: 4,
  black: 0,
  double: 0,
});

const createMrXTickets = (): TicketInventory => ({
  taxi: 4,
  bus: 3,
  underground: 3,
  black: 5,
  double: 2,
});

const generateId = (role: PlayerRole, index?: number): string => {
  if (role === "mrX") return "mrX";
  return `detective_${index}`;
};

const isTransferableTicket = (ticketType: TicketType): boolean => {
  return (
    ticketType === "taxi" ||
    ticketType === "bus" ||
    ticketType === "underground"
  );
};

// ============================================
// STORE IMPLEMENTATION
// ============================================

export const useGameStore = create<GameState>()((set, get) => ({
  // Initial State
  detectives: [],
  mrX: null,
  mrXRound: 1,
  currentRound: 1,
  currentPlayerId: null,
  gameStatus: "setup",
  turnOrder: [],
  winner: null,

  // Setup game with detectives and Mr. X
  setupGame: (detectivesSetup: DetectiveSetup[], mrXSetup: MrXSetup) => {
    // Edge case: Validate inputs
    if (!detectivesSetup || detectivesSetup.length === 0) {
      console.error("Cannot setup game: No detectives provided");
      return;
    }

    if (detectivesSetup.length > 5) {
      console.error("Cannot setup game: Maximum 5 detectives allowed");
      return;
    }

    if (!mrXSetup) {
      console.error("Cannot setup game: Mr. X setup required");
      return;
    }

    // Edge case: Validate station numbers (1-199)
    const allStations = [
      ...detectivesSetup.map((d) => d.startStation),
      mrXSetup.startStation,
    ];

    if (allStations.some((station) => station < 1 || station > 199)) {
      console.error(
        "Cannot setup game: Invalid station number (must be 1-199)"
      );
      return;
    }

    // Edge case: Check for duplicate starting positions
    const uniqueStations = new Set(allStations);
    if (uniqueStations.size !== allStations.length) {
      console.error("Cannot setup game: Duplicate starting stations detected");
      return;
    }

    // Create detectives
    const detectives: Detective[] = detectivesSetup.map((setup, index) => ({
      id: generateId("detective", index),
      name: setup.name || `Detective ${index + 1}`,
      role: "detective",
      color: setup.color,
      startStation: setup.startStation,
      tickets: createDetectiveTickets(),
    }));

    // Create Mr. X
    const mrX: MrX = {
      id: generateId("mrX"),
      name: mrXSetup.name || "Mr. X",
      role: "mrX",
      startStation: mrXSetup.startStation,
      tickets: createMrXTickets(),
    };

    // Create turn order: Mr. X always goes first, then detectives
    const turnOrder = [mrX.id, ...detectives.map((d) => d.id)];

    set({
      detectives,
      mrX,
      turnOrder,
      gameStatus: "setup",
      mrXRound: 1,
      currentRound: 1,
      currentPlayerId: null,
      winner: null,
    });
  },

  // Start the game
  startGame: () => {
    const { mrX, detectives, gameStatus } = get();

    // Edge case: Can't start if not in setup
    if (gameStatus !== "setup") {
      console.error("Cannot start game: Game already started or finished");
      return;
    }

    // Edge case: Validate game is properly set up
    if (!mrX || detectives.length === 0) {
      console.error("Cannot start game: Game not properly set up");
      return;
    }

    set({
      gameStatus: "active",
      currentRound: 1,
      currentPlayerId: mrX.id, // Mr. X always starts
    });
  },

  // Advance to next player's turn
  nextTurn: (isDoubleMove = false) => {
    const { currentPlayerId, turnOrder, currentRound, mrXRound, gameStatus, mrX } = get();

    // Edge case: Can't advance if game not active
    if (gameStatus !== "active") {
      console.error("Cannot advance turn: Game not active");
      return;
    }

    // Edge case: No current player
    if (!currentPlayerId) {
      console.error("Cannot advance turn: No current player");
      return;
    }

    const currentIndex = turnOrder.indexOf(currentPlayerId);

    // Edge case: Current player not found in turn order
    if (currentIndex === -1) {
      console.error("Cannot advance turn: Current player not in turn order");
      return;
    }

    const isLastPlayerInRound = currentIndex === turnOrder.length - 1;
    const isMrX = currentPlayerId === mrX?.id;

    if (isMrX) {
      const roundIncrement = isDoubleMove ? 2 : 1;
      const newMrXRound = mrXRound + roundIncrement;
      set({ mrXRound: newMrXRound });

      if (newMrXRound > 24) {
        get().endGame("detectives");
        return;
      }
    }

    if (isLastPlayerInRound) {
      // Move to next round for detectives
      const newRound = currentRound + 1;
      set({ currentRound: newRound });

      if (newRound > 22) {
        get().endGame("mrX");
        return;
      }
    }

    // Set next player
    const nextIndex = (currentIndex + 1) % turnOrder.length;
    const nextPlayerId = turnOrder[nextIndex];
    set({ currentPlayerId: nextPlayerId });
  },

  // Use a ticket for a player
  useTicket: (playerId: string, ticketType: TicketType): boolean => {
    const { detectives, mrX } = get();

    // Edge case: Validate ticket type
    const validTickets: TicketType[] = [
      "taxi",
      "bus",
      "underground",
      "black",
      "double",
    ];
    if (!validTickets.includes(ticketType)) {
      console.error(`Invalid ticket type: ${ticketType}`);
      return false;
    }

    // Find player
    const player =
      playerId === "mrX" ? mrX : detectives.find((d) => d.id === playerId);

    // Edge case: Player not found
    if (!player) {
      console.error(`Player not found: ${playerId}`);
      return false;
    }

    // Edge case: Player has no tickets of this type
    if (player.tickets[ticketType] <= 0) {
      console.error(
        `Player ${playerId} has no ${ticketType} tickets remaining`
      );
      return false;
    }

    // Edge case: Detectives can't use black or double tickets
    if (
      player.role === "detective" &&
      (ticketType === "black" || ticketType === "double")
    ) {
      console.error(`Detectives cannot use ${ticketType} tickets`);
      return false;
    }

    // Update tickets
    if (player.role === "mrX") {
      set({
        mrX: {
          ...player,
          tickets: {
            ...player.tickets,
            [ticketType]: player.tickets[ticketType] - 1,
          },
        },
      });
    } else {
      // For detectives, reduce their ticket count
      set({
        detectives: detectives.map((d) =>
          d.id === playerId
            ? {
                ...d,
                tickets: {
                  ...d.tickets,
                  [ticketType]: d.tickets[ticketType] - 1,
                },
              }
            : d
        ),
      });

      // Transfer the used ticket to Mr. X (only for transferable tickets)
      get().transferTicketToMrX(ticketType);
    }

    return true;
  },

  // Transfer a ticket to Mr. X (used when detectives make moves)
  transferTicketToMrX: (ticketType: TicketType) => {
    const { mrX } = get();

    // Edge case: Mr. X not found
    if (!mrX) {
      console.error("Cannot transfer ticket: Mr. X not found");
      return;
    }

    // Edge case: Only transfer standard transportation tickets
    if (!isTransferableTicket(ticketType)) {
      console.error(`Cannot transfer ${ticketType} ticket to Mr. X`);
      return;
    }

    set({
      mrX: {
        ...mrX,
        tickets: {
          ...mrX.tickets,
          [ticketType]: mrX.tickets[ticketType] + 1,
        },
      },
    });
  },

  // End the game with a winner
  endGame: (winner: "detectives" | "mrX") => {
    const { gameStatus } = get();

    // Edge case: Game already finished
    if (gameStatus === "finished") {
      console.error("Cannot end game: Game already finished");
      return;
    }

    set({
      gameStatus: "finished",
      winner,
      currentPlayerId: null,
    });
  },

  // Reset all game state
  resetAll: () => {
    set({
      detectives: [],
      mrX: null,
      currentRound: 1,
      currentPlayerId: null,
      gameStatus: "setup",
      turnOrder: [],
      winner: null,
    });
  },

  // Get player by ID
  getPlayerById: (playerId: string): Player | null => {
    const { detectives, mrX } = get();

    if (playerId === "mrX") return mrX;
    return detectives.find((d) => d.id === playerId) || null;
  },

  // Get current player
  getCurrentPlayer: (): Player | null => {
    const { currentPlayerId } = get();
    if (!currentPlayerId) return null;
    return get().getPlayerById(currentPlayerId);
  },

  // Check if player can make a move (has any tickets)
  canPlayerMove: (playerId: string): boolean => {
    const player = get().getPlayerById(playerId);

    if (!player) return false;

    const tickets = player.tickets;

    // Mr. X can move if he has any ticket
    if (player.role === "mrX") {
      return tickets.black > 0 || tickets.double > 0;
    }

    // Detectives can move if they have any transport ticket
    return tickets.taxi > 0 || tickets.bus > 0 || tickets.underground > 0;
  },
}));
