Based on my analysis of the store architecture and the Scotland Yard game flow, here's my comprehensive component plan for the `components/record/` folder:

---

## **Component Architecture Plan**

### **Phase 1: Initial Component List**

#### **Setup & Configuration Components**

1. **`game-setup-screen.tsx`** - Main setup orchestrator

   - Collects detective names, colors, starting stations
   - Collects Mr. X name and starting station
   - Validates no duplicate stations
   - Triggers `setupGame()` and `startGame()`

2. **`detective-setup-form.tsx`** - Individual detective configuration

   - Input fields for name, color picker, station number (1-199)
   - Add/remove detective controls (1-5 detectives)
   - Real-time validation feedback

3. **`mrx-setup-form.tsx`** - Mr. X configuration
   - Name input, starting station
   - PIN creation interface (4-digit numeric)
   - Calls `createPin()` from auth store

#### **Game Play Components**

4. **`game-board-screen.tsx`** - Main game interface container

   - Shows current round, current player turn indicator
   - Houses move recorder and history viewer
   - Game status indicator (active/finished)

5. **`move-recorder.tsx`** - Active move entry interface

   - Conditional rendering based on `currentPlayerId`
   - For Mr. X: PIN authentication gate → move input
   - For Detectives: direct move input
   - Station input (to-station), ticket type selector
   - Calls `logMove()` and `useTicket()` + `nextTurn()`

6. **`ticket-selector.tsx`** - Ticket type picker

   - Visual buttons for taxi/bus/underground/black/double
   - Shows remaining count per ticket type
   - Disables unavailable tickets (e.g., detectives can't select black)
   - Color-coded by transport type

7. **`player-turn-indicator.tsx`** - Current player display
   - Highlights whose turn it is
   - Shows player name, role, color
   - Uses `getCurrentPlayer()` utility

#### **Authentication Components**

8. **`mrx-auth-guard.tsx`** - PIN entry gate for Mr. X moves

   - 4-digit PIN pad
   - Shows lockout timer if `isLocked()`
   - Failed attempt counter
   - Calls `authenticate()`, checks `checkSession()`
   - Auto-logout on session expiry

9. **`pin-setup-modal.tsx`** - Initial PIN creation
   - Numeric keypad for 4-digit entry
   - Confirmation field
   - Used during game setup

#### **History & Display Components**

10. **`move-history-list.tsx`** - Chronological move log viewer

    - Lists all visible moves (uses `moves` array filtered by `isVisible`)
    - For detectives: shows only revealed Mr. X moves
    - Separate authenticated view for Mr. X (full log)
    - Displays round, player, from→to station, ticket type

11. **`mrx-reveal-indicator.tsx`** - Visual marker for reveal rounds

    - Highlights rounds 3, 8, 13, 18, 24
    - Shows countdown to next reveal
    - Displays `getLastMrXRevealedPosition()`

12. **`player-status-panel.tsx`** - Ticket inventory display
    - Shows each player's remaining tickets
    - Color-coded ticket icons with counts
    - Updates after each `useTicket()`

#### **Game Management Components**

13. **`game-controls.tsx`** - Game-level actions

    - End game button (triggers `endGame()`)
    - Reset game button (triggers `resetAll()`)
    - Confirmation modals for destructive actions

14. **`winner-announcement-modal.tsx`** - End game screen
    - Displays winner when `gameStatus === 'finished'`
    - Shows final statistics (total rounds, moves)
    - New game / return to setup buttons

---

### **Phase 2: Refinement After Iteration**

After reviewing the flow, I've identified missing pieces and consolidated some components:

#### **Consolidated/Enhanced Components**

15. **`station-input.tsx`** - Reusable station number input

    - Numeric input with validation (1-199)
    - Optional "from station" display (read-only, shows current position)
    - Used in both setup forms and move recorder

16. **`ticket-inventory-card.tsx`** - Individual player ticket display

    - Mini-component showing single player's tickets
    - Used within `player-status-panel.tsx`
    - Visual icons for each transport type

17. **`round-progress-bar.tsx`** - Visual round tracker

    - Progress indicator showing round 1-24
    - Marks reveal rounds with special styling
    - Shows "Mr. X wins in X rounds" countdown

18. **`move-validation-feedback.tsx`** - Error/success messages
    - Toast/banner for invalid moves
    - Displays validation errors (e.g., "Station out of range", "No tickets remaining")
    - Success confirmations after successful moves

---

## **Complete Feature Flow**

### **Flow Diagram**

```
┌─────────────────────────────────────────────┐
│  APP START                                   │
│  └─> game-setup-screen.tsx                  │
│       ├─> detective-setup-form.tsx (×1-5)   │
│       ├─> mrx-setup-form.tsx                │
│       └─> pin-setup-modal.tsx               │
│            ↓                                 │
│       [setupGame() + startGame()]           │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│  GAME ACTIVE                                 │
│  └─> game-board-screen.tsx                  │
│       ├─> round-progress-bar.tsx            │
│       ├─> player-turn-indicator.tsx         │
│       ├─> player-status-panel.tsx           │
│       │    └─> ticket-inventory-card.tsx    │
│       ├─> mrx-reveal-indicator.tsx          │
│       ├─> move-recorder.tsx                 │
│       │    ├─> IF currentPlayer === 'mrX'   │
│       │    │    └─> mrx-auth-guard.tsx      │
│       │    ├─> station-input.tsx            │
│       │    ├─> ticket-selector.tsx          │
│       │    └─> move-validation-feedback.tsx │
│       ├─> move-history-list.tsx             │
│       └─> game-controls.tsx                 │
└─────────────────────────────────────────────┘
                    ↓
            [Each turn cycle:]
            1. Player identified
            2. (If Mr. X) → Authenticate
            3. Select station + ticket
            4. logMove() + useTicket()
            5. nextTurn()
            6. Repeat
                    ↓
┌─────────────────────────────────────────────┐
│  GAME END (gameStatus === 'finished')       │
│  └─> winner-announcement-modal.tsx          │
│       ├─> Display winner                    │
│       ├─> Show statistics                   │
│       └─> [New Game] → resetAll()           │
└─────────────────────────────────────────────┘
```

---

## **Detailed User Flow**

### **1. Game Setup Phase**

- **User opens app** → lands on `game-setup-screen.tsx`[1]
- **Add detectives** (1-5): Uses `detective-setup-form.tsx` for each[1]
  - Enter name, select color, input starting station (1-199)[1]
  - Validation: no duplicate stations, valid range[1]
- **Configure Mr. X**: Uses `mrx-setup-form.tsx`[1]
  - Enter name, starting station[1]
  - Create 4-digit PIN via `pin-setup-modal.tsx`[1]
  - Calls `createPin()` from auth store[1]
- **Start game** button → calls `setupGame()` then `startGame()`[1]
  - Game status changes: `'setup'` → `'active'`[1]
  - Round 1 begins, `currentPlayerId` set to `'mrX'`[1]

### **2. Active Game Phase**

- **Main screen**: `game-board-screen.tsx` displays:[1]

  - Current round (1-24) via `round-progress-bar.tsx`[1]
  - Active player via `player-turn-indicator.tsx` (uses `getCurrentPlayer()`)[1]
  - All players' tickets via `player-status-panel.tsx`[1]
  - Next reveal countdown via `mrx-reveal-indicator.tsx` (rounds 3,8,13,18,24)[1]

- **Move Recording** (`move-recorder.tsx`):[1]

  **If Mr. X's turn**:

  - `mrx-auth-guard.tsx` appears first[1]
  - Enter PIN → calls `authenticate(pin)`[1]
  - If locked (`isLocked()`), shows timer[1]
  - Failed attempts tracked (lockout after 5)[1]
  - On success: `isAuthenticated = true`, session starts (5 min)[1]
  - Shows move input: `station-input.tsx` + `ticket-selector.tsx`[1]
  - Can select black/double tickets[1]

  **If Detective's turn**:

  - Direct move input (no auth)[1]
  - `station-input.tsx`: enter destination (1-199)[1]
  - `ticket-selector.tsx`: choose taxi/bus/underground[1]
  - Black/double disabled for detectives[1]

  - **Submit move** button:
    - Validates via `move-validation-feedback.tsx`[1]
    - Calls `logMove(playerId, name, role, toStation, ticket, round, fromStation)`[1]
    - Calls `useTicket(playerId, ticketType)` to decrement count[1]
    - Calls `nextTurn()` to advance play[1]

- **History viewing**: `move-history-list.tsx`[1]

  - Detectives see: all detective moves + Mr. X moves where `isVisible === true`[1]
  - Mr. X (authenticated) sees: full log via `getFullMrXLog()`[1]
  - Displays: round, player, from→to, ticket icon[1]

- **Reveal rounds** (3, 8, 13, 18, 24):[1]
  - Mr. X moves logged with `isVisible = true`[1]
  - `mrx-reveal-indicator.tsx` highlights the reveal[1]
  - Detectives see Mr. X's exact position via `getLastMrXRevealedPosition()`[1]

### **3. Game End Phase**

- **Trigger**: Detective lands on Mr. X station OR round 24 completes[1]
- `endGame(winner)` called from store[1]
- `gameStatus` → `'finished'`, `winner` set[1]
- `winner-announcement-modal.tsx` displays:[1]
  - Winner name and role[1]
  - Total rounds played[1]
  - Move statistics[1]
- **Options**: New game (→ `resetAll()`) or exit[1]

---

## **Component Dependencies Summary**

**Top-level screens** (2):

- `game-setup-screen.tsx`
- `game-board-screen.tsx`

**Feature components** (16):

- Setup: `detective-setup-form.tsx`, `mrx-setup-form.tsx`, `pin-setup-modal.tsx`
- Gameplay: `move-recorder.tsx`, `ticket-selector.tsx`, `station-input.tsx`, `player-turn-indicator.tsx`
- Auth: `mrx-auth-guard.tsx`
- Display: `move-history-list.tsx`, `player-status-panel.tsx`, `ticket-inventory-card.tsx`, `round-progress-bar.tsx`, `mrx-reveal-indicator.tsx`
- Control: `game-controls.tsx`, `winner-announcement-modal.tsx`, `move-validation-feedback.tsx`

**Total: 18 components**

---

## **Final Component List for `/components/record/`**

```
components/record/
├── game-setup-screen.tsx          # Main setup orchestrator
├── game-board-screen.tsx          # Main game interface
├── detective-setup-form.tsx       # Detective configuration
├── mrx-setup-form.tsx             # Mr. X configuration
├── pin-setup-modal.tsx            # PIN creation UI
├── move-recorder.tsx              # Move entry interface
├── ticket-selector.tsx            # Ticket type picker
├── station-input.tsx              # Station number input (reusable)
├── player-turn-indicator.tsx      # Current player display
├── mrx-auth-guard.tsx             # PIN authentication gate
├── move-history-list.tsx          # Move log viewer
├── mrx-reveal-indicator.tsx       # Reveal round tracker
├── player-status-panel.tsx        # All players' ticket inventory
├── ticket-inventory-card.tsx      # Single player ticket display
├── round-progress-bar.tsx         # Round 1-24 tracker
├── game-controls.tsx              # End/reset game buttons
├── winner-announcement-modal.tsx  # End game screen
└── move-validation-feedback.tsx   # Error/success messages
```

---

## **Key Design Decisions**

**Component Granularity**: Small, focused components for reusability (e.g., `station-input.tsx`, `ticket-inventory-card.tsx`).[1]

**Conditional Rendering**: `move-recorder.tsx` adapts based on role (Mr. X gets auth gate).[1]

**Store Integration**: Each component directly consumes relevant stores (no prop drilling).[1]

**Validation Layer**: `move-validation-feedback.tsx` centralizes error handling.[1]

**Authentication Flow**: Mr. X actions gated by `mrx-auth-guard.tsx`, with session management.[1]

**Visibility Logic**: `move-history-list.tsx` respects `isVisible` flag for detective view vs authenticated Mr. X view.[1]

---

This plan provides a complete, cohesive component architecture that maps directly to the three-store system and implements the full Scotland Yard digital logbook feature. Ready to proceed with coding when instructed.[1]

[1](https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/12200672/89c08793-c67c-45c3-b4f2-6a50af837a1a/scotland-yard-move-recording.md)
