import {
  Game,
  GameEvent,
  gameResultEnum,
  gameStatusEnum,
  Move,
  Player,
  playerRoleEnum,
  Revelation,
  transportTypeEnum,
} from "../db/schema";

// Extract the types from the const arrays
export type GameStatus = (typeof gameStatusEnum)[number];
export type PlayerRole = (typeof playerRoleEnum)[number];
export type TransportType = (typeof transportTypeEnum)[number];
export type GameResult = (typeof gameResultEnum)[number];

/**
 * Raw database row interfaces for type-safe mapping
 */
export interface GameRow {
  id: number;
  name: string;
  status: GameStatus;
  current_round: number;
  current_turn: number;
  result: GameResult | null;
  mrx_pin: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlayerRow {
  id: number;
  game_id: number;
  name: string;
  role: PlayerRole;
  color: string;
  current_station: number | null;
  is_bobby: boolean;
  taxi_tickets: number;
  bus_tickets: number;
  underground_tickets: number;
  black_tickets: number;
  double_tickets: number;
  created_at: string;
}

export interface MoveRow {
  id: number;
  game_id: number;
  player_id: number;
  round: number;
  turn: number;
  from_station: number | null;
  to_station: number;
  ticket_type: TransportType;
  is_revealed: boolean;
  is_double_move: boolean;
  is_revelation: boolean;
  notes: string | null;
  created_at: string;
}

export interface RevelationRow {
  id: number;
  game_id: number;
  round: number;
  station: number;
  revelation_type: "forced" | "voluntary";
  created_at: string;
}

export interface GameEventRow {
  id: number;
  game_id: number;
  event_type:
    | "move"
    | "revelation"
    | "caught"
    | "game_end"
    | "error"
    | "pin_attempt";
  details: string | null;
  created_at: string;
}

/**
 * Database row mapping functions
 */

/**
 * Map raw database row to Game entity
 */
export function mapRowToGame(row: GameRow): Game {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    currentRound: row.current_round,
    currentTurn: row.current_turn,
    result: row.result,
    mrxPin: row.mrx_pin,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Map raw database row to Player entity
 */
export function mapRowToPlayer(row: PlayerRow): Player {
  return {
    id: row.id,
    gameId: row.game_id,
    name: row.name,
    role: row.role,
    color: row.color,
    currentStation: row.current_station,
    isBobby: row.is_bobby,
    taxiTickets: row.taxi_tickets,
    busTickets: row.bus_tickets,
    undergroundTickets: row.underground_tickets,
    blackTickets: row.black_tickets,
    doubleTickets: row.double_tickets,
    createdAt: row.created_at,
  };
}

/**
 * Map raw database row to Move entity
 */
export function mapRowToMove(row: MoveRow): Move {
  return {
    id: row.id,
    gameId: row.game_id,
    playerId: row.player_id,
    round: row.round,
    turn: row.turn,
    fromStation: row.from_station,
    toStation: row.to_station,
    ticketType: row.ticket_type,
    isRevealed: row.is_revealed,
    isDoubleMove: row.is_double_move,
    isRevelation: row.is_revelation,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

/**
 * Map raw database row to Revelation entity
 */
export function mapRowToRevelation(row: RevelationRow): Revelation {
  return {
    id: row.id,
    gameId: row.game_id,
    round: row.round,
    station: row.station,
    revelationType: row.revelation_type,
    createdAt: row.created_at,
  };
}

/**
 * Map raw database row to GameEvent entity
 */
export function mapRowToGameEvent(row: GameEventRow): GameEvent {
  return {
    id: row.id,
    gameId: row.game_id,
    eventType: row.event_type,
    details: row.details,
    createdAt: row.created_at,
  };
}

/**
 * Map multiple rows to entities
 */
export function mapRowsToGames(rows: GameRow[]): Game[] {
  return rows.map(mapRowToGame);
}

export function mapRowsToPlayers(rows: PlayerRow[]): Player[] {
  return rows.map(mapRowToPlayer);
}

export function mapRowsToMoves(rows: MoveRow[]): Move[] {
  return rows.map(mapRowToMove);
}

export function mapRowsToRevelations(rows: RevelationRow[]): Revelation[] {
  return rows.map(mapRowToRevelation);
}

export function mapRowsToGameEvents(rows: GameEventRow[]): GameEvent[] {
  return rows.map(mapRowToGameEvent);
}
