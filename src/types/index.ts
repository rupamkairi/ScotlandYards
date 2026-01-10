// Re-export all types from schema
export {
  Game,
  GameEvent,
  Move,
  NewGame,
  NewGameEvent,
  NewMove,
  NewPlayer,
  NewRevelation,
  Player,
  Revelation,
  gameEvents,
  gameEventsRelations,
  games,
  gamesRelations,
  moves,
  movesRelations,
  players,
  playersRelations,
  revelations,
  revelationsRelations,
} from "../db/schema";

// Re-export enum arrays and types
export {
  gameResultEnum,
  gameStatusEnum,
  playerRoleEnum,
  transportTypeEnum,
} from "../db/schema";

// Re-export board types
export {
  BoardGraph,
  BoardTransportType,
  Connection,
  MoveValidation,
  Station,
} from "./board";

// Re-export type guards
export {
  isValidGameResult,
  isValidGameStatus,
  isValidPin,
  isValidPlayerRole,
  isValidRound,
  isValidStationId,
  isValidTicketCount,
  isValidTimestamp,
  isValidTransportType,
  isValidTurn,
} from "../utils/typeGuards";

// Re-export database mapping
export {
  GameEventRow,
  GameRow,
  MoveRow,
  PlayerRow,
  RevelationRow,
  mapRowToGame,
  mapRowToGameEvent,
  mapRowToMove,
  mapRowToPlayer,
  mapRowToRevelation,
  mapRowsToGameEvents,
  mapRowsToGames,
  mapRowsToMoves,
  mapRowsToPlayers,
  mapRowsToRevelations,
} from "../utils/databaseMapping";
