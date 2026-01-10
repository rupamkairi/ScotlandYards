import {
  gameResultEnum,
  gameStatusEnum,
  playerRoleEnum,
  transportTypeEnum,
} from "../db/schema";

// Extract the types from the const arrays
export type GameStatus = (typeof gameStatusEnum)[number];
export type PlayerRole = (typeof playerRoleEnum)[number];
export type TransportType = (typeof transportTypeEnum)[number];
export type GameResult = (typeof gameResultEnum)[number];

/**
 * Type guard for GameStatus
 */
export function isValidGameStatus(value: string): value is GameStatus {
  return gameStatusEnum.includes(value as GameStatus);
}

/**
 * Type guard for PlayerRole
 */
export function isValidPlayerRole(value: string): value is PlayerRole {
  return playerRoleEnum.includes(value as PlayerRole);
}

/**
 * Type guard for TransportType
 */
export function isValidTransportType(value: string): value is TransportType {
  return transportTypeEnum.includes(value as TransportType);
}

/**
 * Type guard for GameResult
 */
export function isValidGameResult(value: string | null): value is GameResult {
  return value === null || gameResultEnum.includes(value as GameResult);
}

/**
 * Type guard for station ID (1-199)
 */
export function isValidStationId(value: number): value is number {
  return Number.isInteger(value) && value >= 1 && value <= 199;
}

/**
 * Type guard for round number (1-22)
 */
export function isValidRound(value: number): value is number {
  return Number.isInteger(value) && value >= 1 && value <= 22;
}

/**
 * Type guard for turn number (0-5)
 */
export function isValidTurn(value: number): value is number {
  return Number.isInteger(value) && value >= 0 && value <= 5;
}

/**
 * Type guard for ticket count (non-negative integers)
 */
export function isValidTicketCount(value: number): value is number {
  return Number.isInteger(value) && value >= 0;
}

/**
 * Type guard for 4-digit PIN (1000-9999)
 */
export function isValidPin(value: string): value is string {
  return (
    /^\d{4}$/.test(value) && parseInt(value) >= 1000 && parseInt(value) <= 9999
  );
}

/**
 * Type guard for ISO timestamp
 */
export function isValidTimestamp(value: string): value is string {
  const timestamp = Date.parse(value);
  return !isNaN(timestamp) && timestamp > 0;
}
