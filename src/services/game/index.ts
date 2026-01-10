// Game State Management
export {
  GameStateMachine,
  GameStateTransition,
  createGameStateMachine,
} from "./stateMachine";
export type { GameResult, GameStatus } from "./stateMachine";

// Turn Sequence Management
export { TurnInfo, TurnSequence, createTurnSequence } from "./turnSequence";

// Movement Validation
export {
  AvailableMove,
  MovementResult,
  MovementValidation,
  createMovementValidation,
} from "./movementValidation";
export type { TransportType } from "./movementValidation";

// Revelation System
export { RevelationSystem, createRevelationSystem } from "./revelationSystem";
export type { Revelation } from "./revelationSystem";

// Win Conditions
export { WinCondition, createWinCondition } from "./winCondition";
export type { GameResult as WinResult } from "./winCondition";

// Ticket Management
export {
  TicketAllocation,
  TicketAllocationSystem,
  TicketSummary,
  createTicketAllocationSystem,
} from "./ticketAllocation";
export {
  TicketConsumption,
  createTicketConsumption,
} from "./ticketConsumption";
