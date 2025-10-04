# Scotland Yard — Move Recording Feature

## Overview

This feature implements a digital logbook for Scotland Yard.  
It replaces the physical notebook.  
It manages game state, player moves, and Mr. X authentication using three Zustand stores.

---

## Store Architecture

- **Game Store** (`store/record/game.store.ts`) — game initialization, players, turn flow, tickets.
- **Moves Store** (`store/record/moves.store.ts`) — records and retrieves all moves (digital logbook).
- **Mr. X Auth Store** (`store/record/mrx-auth.store.ts`) — PIN protection for Mr. X.

---

# 1. Game Store (`game.store.ts`)

## States

### `detectives: Detective[]`

Array of detective players.

**Structure**

```ts
{
  id: string,           // e.g., "detective_0"
  name: string,
  role: 'detective',
  color: string,
  startStation: number, // 1-199
  tickets: {
    taxi: number,        // starts 11
    bus: number,         // starts 8
    underground: number, // starts 4
    black: number,       // 0 for detectives
    double: number       // 0 for detectives
  }
}
```

**Purpose:** Tracks detectives, positions, and remaining tickets.

---

### `mrX: MrX | null`

**Structure**

```ts
{
  id: 'mrX',
  name: string,
  role: 'mrX',
  startStation: number, // 1-199
  tickets: {
    taxi: number,        // 0
    bus: number,         // 0
    underground: number, // 0
    black: number,       // starts 5
    double: number       // starts 2
  }
}
```

**Purpose:** Tracks Mr. X's data and special tickets.

---

### `currentRound: number`

- Current round (1–24).
- Default: `1`.

### `currentPlayerId: string | null`

- Active player ID. Values: `'mrX' | 'detective_0' | ... | null`.
- Default: `null`.

### `gameStatus: GameStatus`

- `'setup' | 'active' | 'finished'`.
- Default: `'setup'`.

### `turnOrder: string[]`

- Example: `['mrX', 'detective_0', 'detective_1', ...]`.

### `winner: 'detectives' | 'mrX' | null`

- Default: `null`.

## Actions

### `setupGame(detectivesSetup: DetectiveSetup[], mrXSetup: MrXSetup): void`

- Initializes detectives and Mr. X.
- Validations:
  - 1–5 detectives.
  - Stations between 1–199.
  - No duplicate starting stations.
  - Mr. X setup required.
- Effects:
  - Creates players with ticket inventories.
  - Sets `turnOrder`.
  - Sets game status to `'setup'`.

**DetectiveSetup**

```ts
{
  name: string;
  color: string;
  startStation: number;
}
```

**MrXSetup**

```ts
{
  name: string;
  startStation: number;
}
```

---

### `startGame(): void`

- Validations: status must be `'setup'` and players initialized.
- Effects:
  - `gameStatus = 'active'`
  - `currentRound = 1`
  - `currentPlayerId = 'mrX'`

---

### `nextTurn(): void`

- Validations: game must be `'active'`.
- Logic:
  - Move to next player in `turnOrder`.
  - If last player in round, increment `currentRound` and start with `mrX`.
  - If `currentRound` > 24, end game with Mr. X win.
- Effects: updates `currentPlayerId`, may increment `currentRound` or end game.

---

### `useTicket(playerId: string, ticketType: TicketType): boolean`

- Validations:
  - Player exists.
  - Valid ticket type.
  - Detectives cannot use `'black'` or `'double'`.
  - Player has ticket remaining.
- Effects: decrement ticket count.
- Returns: `true` if success.

---

### `endGame(winner: 'detectives' | 'mrX'): void`

- Validations: game not already finished.
- Effects: set `gameStatus = 'finished'`, set `winner`, clear `currentPlayerId`.

### `resetAll(): void`

Reset all game state to defaults.

### Utility getters

- `getPlayerById(playerId): Player | null`
- `getCurrentPlayer(): Player | null`
- `canPlayerMove(playerId): boolean` — checks ticket availability.

---

# 2. Moves Store (`moves.store.ts`)

## States

### `moves: Move[]`

Chronological history.

**Move Structure**

```ts
{
  id: string,
  playerId: string,
  playerName: string,
  role: 'detective' | 'mrX',
  round: number,           // 1-24
  fromStation: number | null,
  toStation: number,       // 1-199
  ticketUsed: TicketType,
  timestamp: number,       // unix ms
  isVisible: boolean       // visible to detectives
}
```

### `revealRounds: ReadonlyArray<number>`

`[3, 8, 13, 18, 24]` — rounds when Mr. X reveals his position.

## Actions

### `logMove(playerId, playerName, role, toStation, ticketType, round, fromStation?): string | null`

- Validations:
  - Required parameters present.
  - `toStation` in 1–199.
  - `round` in 1–24.
  - Valid ticket for player role.
- Visibility:
  - Detectives: `isVisible = true`.
  - Mr. X: `isVisible = true` only on reveal rounds.
- Effects:
  - Append move to `moves`.
  - Generate unique `id`.
  - Record `timestamp`.
- Returns move id or `null`.

### Retrieval helpers

- `getPlayerMoves(playerId): Move[]`
- `getCurrentRoundMoves(round): Move[]`
- `getMrXVisibleMoves(): Move[]`
- `getFullMrXLog(): Move[]` — authenticated view
- `getLastMrXRevealedPosition(): number | null`
- `getMrXLastKnownStation(): number | null`
- `getLastMoveByPlayer(playerId): Move | null`
- `clearLog(): void`
- `deleteMoveById(moveId): boolean`

---

# 3. Mr. X Authentication Store (`mrx-auth.store.ts`)

## States

- `pin: string | null` — Base64 obfuscated. Default `null`.
- `hasPin: boolean` — Default `false`.
- `isAuthenticated: boolean` — Default `false`.
- `sessionExpiry: number | null` — unix ms or `null`.
- `failedAttempts: number` — 0..5.
- `lockoutUntil: number | null` — unix ms or `null`.

## Actions

### `createPin(pin: string): boolean`

- PIN must be 4 digits numeric.
- No existing PIN allowed.
- Stores obfuscated PIN and sets `hasPin = true`.

### `authenticate(pin: string): boolean`

- Validations:
  - Not locked.
  - PIN exists and format valid.
  - Match stored PIN.
- On success:
  - `isAuthenticated = true`
  - `sessionExpiry = now + 5 minutes`
  - reset `failedAttempts`
- On failure:
  - increment `failedAttempts`
  - if `failedAttempts >= 5` set `lockoutUntil = now + 2 minutes`

### `logout(): void`

- `isAuthenticated = false`
- clear `sessionExpiry`

### `checkSession(): boolean`

- Return `true` if `isAuthenticated` and `now < sessionExpiry`.
- Auto-logout on expiry.

### `clearPin(): void`

Reset all auth state.

### `isLocked(): boolean`

- Return `true` if `lockoutUntil` in future.
- Auto-clear lockout when expired.

### `getRemainingLockoutTime(): number`

Milliseconds left or `0`.

### `resetFailedAttempts(): void`

Sets `failedAttempts = 0` and clears `lockoutUntil`.

---

# Type Definitions

```ts
type PlayerRole = "mrX" | "detective";
type TicketType = "taxi" | "bus" | "underground" | "black" | "double";
type GameStatus = "setup" | "active" | "finished";

interface TicketInventory {
  taxi: number;
  bus: number;
  underground: number;
  black: number;
  double: number;
}
```

---

# Security Notes

## Current Implementation

- PIN stored in-memory with Base64 obfuscation.
- No persistence across app restarts.
- Suitable for casual single-session use.

## Future Enhancement

- Use `expo-secure-store` or device keychain for encrypted persistent storage.
- Suitable for production and sensitive data.

---

# Edge Cases Handled

## Game Store

- Duplicate starting stations.
- Invalid station numbers.
- Too many detectives (>5).
- Missing Mr. X setup.
- Detectives using special tickets.
- Insufficient tickets.
- Actions in wrong game status.
- Auto-win for Mr. X after 24 rounds.

## Moves Store

- Invalid station numbers.
- Invalid round numbers.
- Invalid ticket types.
- Detective using special tickets.
- Missing parameters.
- Empty move histories.

## Auth Store

- Non-numeric PINs.
- Wrong PIN length.
- Multiple PIN creation attempts.
- Session expiration.
- Failed attempt tracking.
- Lockout enforcement.

---

# Usage Example

```ts
import { useGameStore, useMovesStore, useMrXAuthStore } from "@/store";

// 1. Setup Game
const { setupGame, startGame } = useGameStore();
setupGame(
  [
    { name: "Detective 1", color: "red", startStation: 26 },
    { name: "Detective 2", color: "blue", startStation: 50 },
  ],
  { name: "Mr. X", startStation: 100 }
);

// 2. Setup Mr. X PIN
const { createPin } = useMrXAuthStore();
createPin("1234");

// 3. Start Game
startGame();

// 4. Mr. X Authenticates
const { authenticate, isAuthenticated } = useMrXAuthStore();
authenticate("1234");

// 5. Log Mr. X Move
const { logMove } = useMovesStore();
if (isAuthenticated) {
  logMove("mrX", "Mr. X", "mrX", 89, "black", 1, 100);
}

// 6. Advance Turn
const { nextTurn, useTicket } = useGameStore();
useTicket("mrX", "black");
nextTurn();

// 7. Log Detective Move
logMove("detective_0", "Detective 1", "detective", 34, "taxi", 1, 26);
useTicket("detective_0", "taxi");
nextTurn();

// 8. View Moves
const { getMrXVisibleMoves, getPlayerMoves } = useMovesStore();
const mrxReveals = getMrXVisibleMoves();
const det1Moves = getPlayerMoves("detective_0");
```

---

# File Structure

```
store/
├── index.ts
└── record/
    ├── game.store.ts
    ├── moves.store.ts
    └── mrx-auth.store.ts
```

---

# Dependencies

- `zustand` v5.0.8
- `expo` ~54.0.12
- `typescript` ~5.9.2
