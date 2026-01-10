# Scotland Yard - Complementary Move Tracking App
## Development Plan & Architecture Guide

**Project Type:** React Native (Expo)  
**Database:** SQLite (Native, Expo-compatible)  
**Target:** iOS & Android  
**Status:** Pre-Development Plan  

---

## 1. PROJECT OVERVIEW

### Vision
A **complementary move tracking application** for the physical Scotland Yard board game that helps players:
- Track moves and ticket consumption in real-time
- Manage player locations and revelations
- Provide caught alerts and critical move validations
- Store and review complete game histories
- Support multiple concurrent games

### Key Constraints & Decisions
- **Framework:** Strictly Expo (no bare workflow)
- **Database:** SQLite (expo-sqlite v14+)
- **UI Library:** React Native Paper or NativeBase (modern, Expo-compatible)
- **State Management:** Zustand or Jotai (lightweight, Expo-friendly)
- **Routing:** Expo Router (native file-based routing)
- **Focus:** Functionality > Design (but balanced UI/UX expected)

---

## 2. CORE FEATURES BREAKDOWN

### Feature 1: Precise Move Tracking & Validation

#### 1.1 Move Recording
```
Scope:
- Record Mr X move with hidden ticket type (Taxi/Bus/Tube/Black/DoubleMove)
- Record Detective moves with visible ticket type
- Validate move against board graph (199 stations, colored routes)
- Track ticket consumption per player
- Log move sequence with round/turn information

Data Captured Per Move:
{
  moveId: UUID
  gameId: UUID
  round: number (1-22)
  turn: number (1-6: X then 5 detectives)
  playerId: UUID
  fromStation: number (1-199)
  toStation: number (1-199)
  ticketType: 'taxi' | 'bus' | 'tube' | 'black' | 'double'
  isRevealed: boolean (false for Mr X until revelation)
  timestamp: ISO timestamp
  notes: string (optional)
}
```

#### 1.2 Ticket Counting
```
Real-Time Tracking:
- Detective: Display remaining tickets (Taxi: max 11, Bus: max 8, Tube: max 4)
- Mr X: Track available black tickets (max 5) and double-move tickets (max 2)
- Central pool: Track available colored tickets (consumed by detectives)
- Alert when detective runs out of tickets for a transport type
- Warn when Mr X is low on black/double tickets

Visual Representation:
- Ticket board UI per player (card-based or grid layout)
- Progress indicators for ticket depletion
- Color-coded ticket types (yellow, turquoise, red, black)
```

#### 1.3 Revelations
```
System Rules (per Scotland Yard):
- Mr X reveals location after rounds: 3, 8, 13, 18, 22
- Manual revelation option (Mr X can reveal voluntarily)
- Detective can surface Mr X if on same station

Data Structure:
{
  revelationId: UUID
  gameId: UUID
  round: number
  forcedOrVoluntary: 'forced' | 'voluntary'
  station: number
  mrXActualPosition: number
  revealedAt: timestamp
}

UI Feedback:
- Highlight revelation rounds (3, 8, 13, 18, 22)
- Modal/Toast when revelation happens
- Show Mr X's actual position on board map
```

#### 1.4 Caught Alerts
```
Win Condition Detection:
- Any detective lands on Mr X's station = detectives win
- Triggered after detective move completes
- Validation: check all detective positions against Mr X's current position

Alert System:
- Modal alert: "Detective [Color] has caught Mr X at Station [Number]!"
- Automatic game state transition to: FINISHED (detectives_won)
- Log final move and timestamp
- Prevent further moves post-capture

Data Capture:
{
  caughtId: UUID
  gameId: UUID
  round: number
  turn: number
  detectiveName: string
  detectiveColor: string
  station: number
  caughtAt: timestamp
}
```

#### 1.5 Critical & Edge Cases
```
Edge Cases to Handle:

1. No Legal Moves for Mr X
   - Check if Mr X can legally move from current station
   - If no available tickets for any connected route: Mr X loses immediately
   - Alert: "Mr X has no legal moves. Detectives win!"
   - Log: {case: 'no_legal_moves', gameId, round, mrXStation}

2. No Legal Moves for Detective
   - Detective's turn is skipped (not an error, by design)
   - Log: {case: 'detective_no_moves', detectives_color, round, station}

3. Ticket Exhaustion for Transport Type
   - Track when a detective uses last taxi/bus/tube ticket
   - Warn: "Only [N] taxi tickets remaining for [Color]"
   - Prevent move if no valid tickets available

4. Station Occupation Conflict
   - Two detectives cannot occupy same station
   - Validation: after move, check station is unique
   - Alert: "Station [N] already occupied by [Color]. Choose another move."
   - Prevent invalid move

5. Mr X Double-Move Sequence
   - DoubleMove ticket used: Mr X moves twice in same round
   - First move recorded (hidden or black ticket)
   - Second move recorded (hidden or black ticket)
   - Both moves logged before detective turns
   - Validate: Mr X has double-move ticket available

6. Black Ticket / Ferry Crossings
   - Black ticket can be used on any colored route OR Thames ferry
   - Ferries: hardcoded stations (specific London Thames crossings)
   - Alert: "Mr X used Black Ticket from [From] to [To]"
   - Detectives see ticket used but not destination

7. Game Loop Protection
   - Prevent moves after game is finished (caught or round 22 expired)
   - Prevent retroactive move edits (only record, not modify past moves)
   - Prevent turn out-of-sequence (X before detectives, in order)

8. Password Protection for Mr X Moves
   - 4-digit PIN entered before revealing Mr X's hidden move details
   - If incorrect: deny access, log attempt
   - If correct: unlock move details for review or correction

9. Revelation Timing
   - Auto-trigger revelation at correct rounds (3, 8, 13, 18, 22)
   - If Mr X already caught before revelation: skip (game already over)
   - If Mr X voluntarily reveals earlier: allowed, logged as 'voluntary'

10. Round 22 Game End
    - If Mr X survives to round 22 without being caught: Mr X wins
    - Auto-transition game state to: FINISHED (mrx_won)
    - Log: {case: 'game_survived_to_round_22', gameId, mrXWins: true}
```

---

### Feature 2: Player Creation & Management

#### 2.1 Player Setup
```
Game Creation Flow:
1. Create new game (Game Name, Date, Notes)
2. Add players:
   - Player Name (required)
   - Role: Detective or Mr X (required)
   - Detective Color: Red/Blue/Green/Yellow/Black (unique per detective)
   - Initial Location: Select from 199 stations (drawn from start card deck or manual)
   - Add up to 5 detectives + 1 Mr X

Data Model:
{
  gameId: UUID (primary key)
  gameName: string
  gameStatus: 'setup' | 'in_progress' | 'finished'
  currentRound: number
  currentTurn: number
  mrXWon: boolean (null if in progress)
  createdAt: timestamp
  startedAt: timestamp (null if not started)
  finishedAt: timestamp (null if not finished)
  notes: string
}

{
  playerId: UUID
  gameId: UUID (foreign key)
  name: string
  role: 'detective' | 'mrx'
  color: 'red' | 'blue' | 'green' | 'yellow' | 'black' (null for Mr X)
  currentStation: number (1-199)
  joinedAt: timestamp
}
```

#### 2.2 Role & Color Selection
```
Selection Logic:
- First player selected = Mr X (can be changed)
- Remaining 1-5 players = Detectives
- Each detective gets unique color (red, blue, green, yellow, black)
- Color selection: Dropdown or color picker
- Initial location: Station picker (1-199 stations labeled)

UI Components:
- "New Game" screen with game metadata form
- Player list builder (add/remove players)
- Color selector per detective
- Station selector per player (autocomplete station search)
- Role toggle (Detective <-> Mr X)
- Validation: ensure 1 Mr X + 1-5 Detectives before starting
```

#### 2.3 Password Protection (Mr X Moves)
```
4-Digit PIN System:
- Set PIN during game setup (optional, can be empty)
- 4 digits, no leading zeros allowed (1000-9999)
- NO hashing (plain storage in SQLite for this specific use case)
- Stored per game (tied to Mr X move interactions)

Access Control:
- When Mr X makes hidden move: PIN prompt appears
- When anyone tries to view Mr X's hidden move details: PIN prompt
- When reviewing past Mr X moves: PIN prompt
- Incorrect PIN: error alert, attempt logged
- Correct PIN: reveal hidden data for 5 minutes (session-based)

Data Model:
{
  gameId: UUID
  mrxPin: string (4 digits) nullable
  pinAttempts: number (tracking failed attempts)
  lastPinAccessTime: timestamp (for session timeout)
}
```

---

### Feature 3: Game Store, Loop & Progress Tracking

#### 3.1 Game Loop & State Management
```
Game States:
┌─────────────┐
│    SETUP    │ (Players created, not started)
└──────┬──────┘
       │ (Start Game)
       ▼
┌─────────────┐
│ IN_PROGRESS │ (Moves being recorded)
└──────┬──────┘
       │
       ├─ (Mr X caught) ──────┐
       │                      │
       ├─ (Round 22 ended) ───┤
       │                      │
       └─ (Mr X no moves) ────┤
                              │
                         ┌────▼─────┐
                         │ FINISHED  │
                         └───────────┘

Round/Turn Structure:
- Game has max 22 rounds
- Each round: Mr X moves (1 turn), then Detectives move (5 turns max)
- Turn sequence: 0 (Mr X), 1-5 (Detectives in order)
- After round 22: game auto-finishes, Mr X wins if not caught

State Machine:
{
  gameId: UUID
  currentRound: number (1-22, increments after all detective turns)
  currentTurn: number (0-5, resets at new round)
  gameStatus: 'setup' | 'in_progress' | 'finished'
  mrXWon: boolean (true if Mr X survives round 22)
  caughtBy: UUID player_id (null if Mr X won)
  caughtAt: timestamp
  lastMoveAt: timestamp
}
```

#### 3.2 Game Storage (SQLite Schema)
```
Tables:

1. games
   - gameId: UUID (PK)
   - gameName: TEXT
   - gameStatus: TEXT (setup | in_progress | finished)
   - currentRound: INTEGER
   - currentTurn: INTEGER
   - mrXWon: BOOLEAN
   - caughtBy: UUID FK (nullable)
   - createdAt: DATETIME
   - startedAt: DATETIME (nullable)
   - finishedAt: DATETIME (nullable)
   - notes: TEXT (nullable)
   - mrxPin: TEXT (4 digits, nullable)

2. players
   - playerId: UUID (PK)
   - gameId: UUID (FK)
   - name: TEXT
   - role: TEXT (detective | mrx)
   - color: TEXT (nullable: red | blue | green | yellow | black)
   - currentStation: INTEGER (1-199)
   - joinedAt: DATETIME

3. moves
   - moveId: UUID (PK)
   - gameId: UUID (FK)
   - round: INTEGER
   - turn: INTEGER
   - playerId: UUID (FK)
   - fromStation: INTEGER
   - toStation: INTEGER
   - ticketType: TEXT (taxi | bus | tube | black | double)
   - isRevealed: BOOLEAN
   - createdAt: DATETIME
   - notes: TEXT (nullable)

4. player_tickets
   - ticketId: UUID (PK)
   - gameId: UUID (FK)
   - playerId: UUID (FK)
   - ticketType: TEXT (taxi | bus | tube | black | double)
   - remaining: INTEGER
   - lastUpdated: DATETIME

5. revelations
   - revelationId: UUID (PK)
   - gameId: UUID (FK)
   - round: INTEGER
   - station: INTEGER
   - revelationType: TEXT (forced | voluntary)
   - createdAt: DATETIME

6. game_events (optional: detailed audit log)
   - eventId: UUID (PK)
   - gameId: UUID (FK)
   - eventType: TEXT (move | revelation | caught | game_end | error)
   - details: JSON
   - createdAt: DATETIME
```

#### 3.3 Save & Load Functionality
```
Save Operations:
- Auto-save after every move (move added to moves table)
- Auto-save after state change (game status updated)
- Manual save option: explicit button (for backup/checkpoint)

Load Operations:
- On app startup: list all saved games (sorted by date, status)
- Load game: fetch game record + all associated moves, players, tickets
- Hydrate game state from database: reconstruct board state, player positions
- Resume game: show last move, prompt for next player's turn

UI Flows:
1. Home Screen: Show list of games
   - Display: Game Name, Status, Player Count, Last Modified, Mr X Won (if finished)
   - Actions per game: Resume, Review, Delete, Duplicate
   - New Game button

2. Game Screen: In-progress game
   - Display: Current round/turn, player standings, board state
   - Current player indicator
   - Move entry form (or move picker)
   - Undo last move option (if applicable)
   - Save game button

3. Review Screen: Finished game or game replay
   - Move list with timeline scrubber
   - Replay game move-by-move
   - Export game summary (text or JSON)
   - Delete game option
```

#### 3.4 Review & Replay Older Games
```
Replay Functionality:
- Load finished game
- Show move sequence with play/pause/next/prev controls
- Scrubber timeline (jump to any round/turn)
- Display board state at each move
- Show ticket counts at each state
- Filter moves by player
- Annotations: notes attached to moves

Review Data Display:
- Game Summary: Name, Date, Players, Winner, Duration
- Move List: Detailed table (Round, Turn, Player, From, To, Ticket, Time)
- Statistics: 
  * Moves per player
  * Ticket usage breakdown
  * Most visited stations
  * Revelations timeline
- Export: JSON or CSV format

Edge Cases in Review:
- If game has password: require PIN to see Mr X's hidden moves
- Option to hide/show Mr X details during replay
- If game interrupted (incomplete): show "Game Incomplete" warning
```

---

## 3. TECHNOLOGY STACK & LIBRARY SELECTION

### 3.1 Core Expo Framework
```
expo: ^52.0.0
react-native: ^0.76.0
react: ^19.0.0
expo-router: ^3.4.0 (file-based navigation)
```

### 3.2 Database Layer
```
Library: expo-sqlite
Version: ^14.0.0
Why: 
- Native SQLite for React Native
- Fully compatible with Expo (no bare workflow needed)
- Supports async database operations
- Built-in transaction support
- Well-documented for Expo

Implementation:
- Direct SQL queries (no ORM for simplicity)
- Utility functions: db.executeSql(), db.transactionAsync()
- Initialize DB schema on app launch
- Backup mechanism: export DB to JSON periodically
```

### 3.3 UI Component Library
```
Library: React Native Paper
Version: ^5.x or NativeBase ^3.x
Why:
- Modern Material Design 3 component set
- Full Expo support
- Pre-built components: Button, Card, TextField, Modal, FlatList, etc.
- Theming system (light/dark mode support)
- Accessibility features

Alternatives Considered:
- NativeBase: Similar scope, slightly more flexible theming
- expo-components: Minimal, lightweight (if Paper feels heavy)

Recommendation: React Native Paper (better documentation, active maintenance)

Core Components to Use:
- Button, IconButton for actions
- Card for game/player display
- TextField for input forms
- Modal for dialogs (PIN entry, alerts)
- FlatList for game lists, move history
- Chip for player colors/tags
- SegmentedButtons for role/status selection
- ProgressBar for ticket counts
```

### 3.4 State Management
```
Library: Zustand
Version: ^4.x
Why:
- Lightweight (no boilerplate)
- Minimal Expo footprint
- Easy to learn, powerful for game state
- Supports middleware (logging, persistence)
- Better performance than Redux for this use case

Alternative: Jotai (atom-based, also lightweight)

Store Structure:
1. gameStore
   - currentGame: Game
   - currentRound: number
   - currentTurn: number
   - gameStatus: string
   - actions: {startGame, recordMove, endGame, loadGame, saveGame}

2. playerStore
   - players: Player[]
   - playerPositions: {playerId: station}
   - playerTickets: {playerId: {taxi, bus, tube, black, double}}
   - actions: {addPlayer, removePlayer, updateStation, updateTickets}

3. moveStore
   - moves: Move[]
   - actions: {recordMove, undoMove, getMovesByPlayer}

4. uiStore
   - loading: boolean
   - selectedGame: UUID
   - navigationState: string
   - actions: {setLoading, selectGame, navigate}
```

### 3.5 Additional Libraries
```
UUID Generation:
- expo-crypto or uuid library
- For gameId, playerId, moveId generation

Date/Time:
- date-fns (lightweight, tree-shakeable)
- For timestamp formatting, round calculations

JSON Export/Import:
- Native JSON (built-in, sufficient)
- Optional: react-native-share for file sharing

Form Handling:
- React Hook Form (if complex forms needed)
- Or: useState + custom validation (simpler for this app)

Navigation:
- expo-router (file-based, built into Expo)
- Directory structure: app/(tabs)/(moves)/, app/(admin)/

Theming:
- React Native Paper theming system
- Optional: expo-appearance for dark mode detection
```

---

## 4. APP ARCHITECTURE & STRUCTURE

### 4.1 Directory Structure
```
scotland-yard-tracker/
├── app/
│   ├── _layout.tsx (root layout with theming)
│   ├── index.tsx (home/splash screen)
│   ├── (home)/
│   │   ├── _layout.tsx
│   │   ├── games-list.tsx (all saved games)
│   │   ├── new-game.tsx (game creation)
│   │   └── game-details.tsx (load before play)
│   ├── (game)/
│   │   ├── _layout.tsx
│   │   ├── play.tsx (active game screen)
│   │   ├── move-tracker.tsx (move entry UI)
│   │   ├── board-view.tsx (visual board state)
│   │   └── ticket-board.tsx (player tickets display)
│   ├── (review)/
│   │   ├── _layout.tsx
│   │   ├── game-history.tsx (replay game)
│   │   ├── move-list.tsx (detailed move timeline)
│   │   └── game-stats.tsx (game statistics)
│   └── (settings)/
│       ├── _layout.tsx
│       ├── app-settings.tsx
│       └── about.tsx
├── src/
│   ├── db/
│   │   ├── schema.ts (SQLite schema definitions)
│   │   ├── db.ts (database initialization & helpers)
│   │   ├── queries/
│   │   │   ├── games.ts
│   │   │   ├── players.ts
│   │   │   ├── moves.ts
│   │   │   ├── tickets.ts
│   │   │   └── revelations.ts
│   │   └── migrations.ts (DB schema updates)
│   ├── store/
│   │   ├── gameStore.ts (Zustand)
│   │   ├── playerStore.ts
│   │   ├── moveStore.ts
│   │   └── uiStore.ts
│   ├── utils/
│   │   ├── board.ts (station graph, validation)
│   │   ├── validators.ts (move validation, edge cases)
│   │   ├── gameLogic.ts (turn sequence, win conditions)
│   │   ├── crypto.ts (PIN hashing/verification - optional)
│   │   └── helpers.ts (common utilities)
│   ├── types/
│   │   ├── game.ts
│   │   ├── player.ts
│   │   ├── move.ts
│   │   ├── board.ts
│   │   └── index.ts (barrel export)
│   ├── components/
│   │   ├── GameCard.tsx (game list item)
│   │   ├── PlayerList.tsx (player management)
│   │   ├── MoveForm.tsx (move entry)
│   │   ├── StationPicker.tsx (station selection modal)
│   │   ├── TicketBoard.tsx (ticket display)
│   │   ├── BoardView.tsx (visual representation)
│   │   ├── MoveTimeline.tsx (replay component)
│   │   ├── PinProtection.tsx (PIN entry)
│   │   └── AlertModals.tsx (game alerts)
│   ├── constants/
│   │   ├── stations.ts (all 199 stations with coordinates)
│   │   ├── routes.ts (colored transport routes)
│   │   ├── ferries.ts (Thames ferry crossings)
│   │   └── appConfig.ts (app-wide constants)
│   └── hooks/
│       ├── useGameState.ts (game logic hook)
│       ├── useDatabase.ts (DB operations hook)
│       ├── useValidation.ts (move validation hook)
│       └── useBoardGraph.ts (graph traversal hook)
├── app.json (Expo config)
├── package.json
└── tsconfig.json
```

### 4.2 Core Modules & Responsibilities

#### Database Module (src/db/)
```
Responsibility: All SQLite interactions
- Initialize DB schema on app startup
- Provide CRUD operations for all entities
- Handle transactions (multi-step operations)
- Backup/restore functionality
- Error handling & logging

Key Files:
1. db.ts
   - openDatabase()
   - initializeSchema()
   - closeDatabase()
   - executeSql(query, params)
   - transactionAsync(callback)

2. queries/games.ts
   - createGame(game: GameData)
   - getGame(gameId: UUID)
   - listGames()
   - updateGameStatus(gameId, status)
   - deleteGame(gameId)
   - saveGame(game: FullGameState)

3. queries/moves.ts
   - recordMove(move: MoveData)
   - getMovesByGame(gameId)
   - getMovesByPlayer(gameId, playerId)
   - undoLastMove(gameId)
   - getMoveSequence(gameId, fromRound, toRound)

4. queries/players.ts
   - addPlayer(player: PlayerData)
   - getPlayer(playerId)
   - getPlayersByGame(gameId)
   - updatePlayerStation(playerId, station)
   - deletePlayer(playerId)

5. queries/tickets.ts
   - initializeTickets(gameId, playerId)
   - updateTicketCount(gameId, playerId, ticketType, change)
   - getTicketCounts(gameId, playerId)
   - getTicketsForAllPlayers(gameId)

Error Handling:
- Try-catch around all async DB operations
- Return {data, error} tuple or throw specific errors
- Log SQL errors with query context
```

#### Game Logic Module (src/utils/)
```
Responsibility: Game rules, validation, state transitions

Key Files:
1. board.ts
   - Station graph data (199 stations, connections)
   - getConnectedStations(station, transportType)
   - getRoute(from, to) - find path on board
   - getAllStationsByTransport(transportType)
   - isValidMove(from, to, transportType)
   - Station data: {id, name, x, y, taxiLines, busLines, tubeLines}

2. gameLogic.ts
   - turnSequence() - whose turn? when to increment round?
   - isGameOver() - win condition checks
   - calculateWinner(game)
   - canMrXMove(station, availableTickets)
   - checkCatchCondition(mrXStation, detectiveStations)
   - progressTurn(game) - increment turn/round
   - initializeGame(players) - setup initial state

3. validators.ts
   - validateMove(move, boardState, playerTickets)
   - validateMoveSequence(moves) - ensures chronological integrity
   - validatePlayerColors(players) - uniqueness
   - validateStationOccupancy(players) - no duplicates
   - validateRoundNumber(round) - 1-22 range
   - validateTicketUsage(player, ticketType) - has ticket?
   - validatePinAttempt(gameId, pin)

4. helpers.ts
   - generateUUID()
   - formatStationName(id)
   - formatTicketType(type)
   - calculateGameDuration(start, end)
   - formatDatetime(date)
   - getNextRoundNumber(current)
```

#### State Management (src/store/)
```
Responsibility: Global app state (Zustand stores)

1. gameStore
   - currentGameId: UUID | null
   - gameStatus: 'setup' | 'in_progress' | 'finished'
   - currentRound: number
   - currentTurn: number (0 = Mr X, 1-5 = Detectives)
   - actions:
     * startGame(gameId)
     * recordMove(move)
     * endGame(winner)
     * loadGame(gameId)
     * progressTurn()

2. playerStore
   - players: {[playerId]: Player}
   - positions: {[playerId]: stationNumber}
   - actions:
     * addPlayer(player)
     * updatePosition(playerId, station)
     * getPlayer(playerId)
     * getPlayersByRole(role)

3. moveStore
   - moves: Move[]
   - actions:
     * addMove(move)
     * getMovesByRound(round)
     * undoLastMove()

4. uiStore
   - selectedGame: UUID | null
   - loading: boolean
   - showPinModal: boolean
   - currentAlert: Alert | null
   - actions:
     * setSelectedGame(id)
     * setLoading(bool)
     * showAlert(message, type)
```

#### Components Module (src/components/)
```
Responsibility: UI components (React Native Paper base)

Key Components:
1. GameCard.tsx
   - Display game summary (name, player count, status)
   - Actions: resume, review, delete
   - Props: game: Game, onResume, onReview, onDelete

2. PlayerList.tsx
   - Add/remove/edit players during setup
   - Color picker, role selector
   - Props: players: Player[], editable: boolean

3. MoveForm.tsx
   - Select from station, to station, ticket type
   - Submit move
   - Show validation errors
   - Props: currentPlayer: Player, onSubmit, availableTickets

4. StationPicker.tsx
   - Modal with searchable station list (199 options)
   - Filter by transport type
   - Props: onSelect, currentStation, allowedTransport

5. TicketBoard.tsx
   - Visual ticket display (card per player)
   - Remaining count per ticket type
   - Color-coded (yellow, turquoise, red, black)
   - Props: players: Player[], tickets: TicketCounts

6. MoveTimeline.tsx
   - Move list with replay controls
   - Play/pause/next/prev buttons
   - Timeline scrubber
   - Props: game: Game, moves: Move[]

7. PinProtection.tsx
   - 4-digit PIN entry modal
   - Numeric keyboard
   - Submit/cancel buttons
   - Props: onSubmit, onCancel, gameId

8. AlertModals.tsx
   - Caught alert
   - No legal moves alert
   - Game over alert
   - Props: type: AlertType, data: any
```

---

## 5. DEVELOPMENT PHASES & MILESTONES

### Phase 1: Foundation & Setup (Week 1)
**Objective:** Project scaffolding, DB schema, core utilities

Tasks:
- [ ] Expo project initialization with TypeScript
- [ ] Install dependencies (expo-sqlite, react-native-paper, zustand, etc.)
- [ ] Create directory structure
- [ ] Implement SQLite schema & initialization
- [ ] Create type definitions (TypeScript interfaces)
- [ ] Implement board.ts (199 stations, routes, connections)
- [ ] Create validators.ts (core validation functions)
- [ ] Basic routing setup with Expo Router

Deliverable:
- Blank app that initializes SQLite successfully
- Database schema verified
- Board data structure working
- Type system in place

### Phase 2: Game Management (Week 2)
**Objective:** Create, list, load, save games

Tasks:
- [ ] Implement database queries (games, players tables)
- [ ] Create gameStore & playerStore (Zustand)
- [ ] Build Home screen (games list)
- [ ] Build New Game screen (player creation, setup)
- [ ] Implement load/save functionality
- [ ] Create GameCard component
- [ ] Create PlayerList component
- [ ] Basic navigation between screens

Deliverable:
- Can create games with players
- Games persist to SQLite
- Can load existing games
- Can delete games
- Players assigned colors & roles

### Phase 3: Move Tracking & Validation (Week 3)
**Objective:** Core game loop, move recording, validation

Tasks:
- [ ] Implement moveStore (Zustand)
- [ ] Create moveLogic.ts (turn sequence, progression)
- [ ] Implement move recording (database & store)
- [ ] Build MoveForm component (from/to/ticket selection)
- [ ] Build StationPicker modal
- [ ] Implement move validators
- [ ] Build Play screen (active game UI)
- [ ] Implement ticket counting & tracking
- [ ] Test edge cases (no legal moves, occupied stations, etc.)

Deliverable:
- Can record moves for Mr X and Detectives
- Moves validated against board graph
- Tickets decremented correctly
- Turn sequence progresses properly
- Game state updates in real-time

### Phase 4: Game Flow & Win Conditions (Week 4)
**Objective:** Revelations, caught detection, game endings

Tasks:
- [ ] Implement revelation logic (forced rounds 3, 8, 13, 18, 22)
- [ ] Implement caught detection (detectives win condition)
- [ ] Implement round 22 timeout (Mr X wins)
- [ ] Build AlertModals component
- [ ] Implement game end states
- [ ] Store game results to database
- [ ] Create game summary display
- [ ] Test all win/loss conditions

Deliverable:
- Revelations trigger automatically at correct rounds
- Caught alerts display with proper messaging
- Game-over states recognized
- Game results saved properly
- All edge cases handled

### Phase 5: Review & Replay (Week 5)
**Objective:** Game history, move replay, statistics

Tasks:
- [ ] Create Review screen
- [ ] Build MoveTimeline component (move list)
- [ ] Implement replay controls (play/pause/next/prev)
- [ ] Build move scrubber (jump to round/turn)
- [ ] Create game statistics display
- [ ] Implement PIN protection for review
- [ ] Build move filter (by player)
- [ ] Export game data (JSON/CSV)

Deliverable:
- Can view finished games
- Can replay games move-by-move
- Can jump to specific rounds/turns
- Statistics show move counts, ticket usage, etc.
- PIN protection works for Mr X sensitive data

### Phase 6: UI Polish & Features (Week 6)
**Objective:** PIN protection, design refinement, testing

Tasks:
- [ ] Implement PIN entry (4 digits, validation)
- [ ] Add PIN protection to Mr X move creation
- [ ] Design theming (light/dark mode)
- [ ] Create app settings screen
- [ ] Implement dark mode support
- [ ] Add game duplication (copy existing game)
- [ ] Create about/help screens
- [ ] Comprehensive testing (all flows)
- [ ] Performance optimization

Deliverable:
- Complete UI with React Native Paper theming
- PIN protection working
- Settings screen functional
- Help documentation in app
- App ready for testing

### Phase 7: Testing & Deployment (Week 7)
**Objective:** QA, bug fixes, final optimization

Tasks:
- [ ] Manual testing (all features)
- [ ] Edge case testing (all listed edge cases)
- [ ] Performance testing (large move sets)
- [ ] Database stress testing
- [ ] Error handling & logging
- [ ] Accessibility review
- [ ] Build production APK/IPA
- [ ] Upload to App Store / Play Store (if desired)

Deliverable:
- Bug-free production build
- All features tested & verified
- Performance optimized
- Documentation complete

---

## 6. KEY IMPLEMENTATION DETAILS

### 6.1 Board Graph Structure
```typescript
// stations.ts - 199 London stations

interface Station {
  id: number; // 1-199
  name: string;
  region: string;
  coordinates: {x: number; y: number};
  taxiConnections: number[];
  busConnections: number[];
  tubeConnections: number[];
}

// Example
const stations: Record<number, Station> = {
  1: {
    id: 1,
    name: "Scotland Yard",
    region: "Westminster",
    coordinates: {x: 95, y: 120},
    taxiConnections: [2, 6, 8, 13],
    busConnections: [5, 9],
    tubeConnections: [10, 15],
  },
  // ... 198 more stations
};

// routes.ts - Transport connections
const TRANSPORT_TYPES = {
  TAXI: 'taxi',
  BUS: 'bus',
  TUBE: 'tube',
  BLACK: 'black', // Any route or ferry
  DOUBLE: 'double', // Two moves
};

const FERRIES = [
  {from: 95, to: 157}, // Thames crossing
  {from: 157, to: 174},
  // ...
];

// Helper function
function getConnectedStations(
  stationId: number,
  transportType: string
): number[] {
  const station = stations[stationId];
  switch (transportType) {
    case 'taxi': return station.taxiConnections;
    case 'bus': return station.busConnections;
    case 'tube': return station.tubeConnections;
    case 'black':
      // Black ticket: any colored route OR ferry
      const all = [
        ...station.taxiConnections,
        ...station.busConnections,
        ...station.tubeConnections,
      ];
      const ferryDests = FERRIES
        .filter(f => f.from === stationId)
        .map(f => f.to);
      return [...new Set([...all, ...ferryDests])];
    default: return [];
  }
}
```

### 6.2 Move Validation Logic
```typescript
// validators.ts

function validateMove(
  move: MoveData,
  boardState: BoardState,
  playerTickets: TicketCounts
): {valid: boolean; error?: string} {
  // 1. Check player has ticket
  if (playerTickets[move.ticketType] <= 0) {
    return {valid: false, error: `No ${move.ticketType} tickets available`};
  }

  // 2. Check move is on board graph
  const connected = getConnectedStations(move.fromStation, move.ticketType);
  if (!connected.includes(move.toStation)) {
    return {valid: false, error: 'Station not reachable from current location'};
  }

  // 3. Check destination not occupied (for detectives)
  if (boardState.role === 'detective') {
    const occupied = Object.values(boardState.positions).includes(move.toStation);
    if (occupied && boardState.positions[move.playerId] !== move.toStation) {
      return {valid: false, error: 'Station already occupied by another player'};
    }
  }

  // 4. Check Mr X has legal moves (before final move validation)
  if (boardState.role === 'mrx') {
    const hasAnyMove = hasLegalMoveAvailable(
      move.toStation,
      playerTickets
    );
    if (!hasAnyMove) {
      return {valid: false, error: 'Mr X has no legal moves - you lose!'};
    }
  }

  // 5. Validate round & turn sequence
  if (move.round < 1 || move.round > 22) {
    return {valid: false, error: 'Invalid round number'};
  }

  return {valid: true};
}

function hasLegalMoveAvailable(
  currentStation: number,
  availableTickets: TicketCounts
): boolean {
  const transports = ['taxi', 'bus', 'tube', 'black'];
  for (const transport of transports) {
    if (availableTickets[transport] > 0) {
      const connected = getConnectedStations(currentStation, transport);
      if (connected.length > 0) return true;
    }
  }
  return false;
}
```

### 6.3 Game Turn Progression
```typescript
// gameLogic.ts

interface GameState {
  currentRound: number; // 1-22
  currentTurn: number;  // 0 (Mr X), 1-5 (Detectives)
  // ...
}

function getNextTurn(game: GameState): {round: number; turn: number} {
  if (game.currentTurn === 0) {
    // Mr X just moved, detectives' turn
    return {round: game.currentRound, turn: 1};
  }
  
  if (game.currentTurn < 5) {
    // Detectives' turns (1-5), move to next detective
    return {round: game.currentRound, turn: game.currentTurn + 1};
  }
  
  // All detectives finished, advance to next round
  if (game.currentRound < 22) {
    return {round: game.currentRound + 1, turn: 0};
  }
  
  // Game over: Mr X survived 22 rounds
  return {round: 22, turn: 0}; // End state
}

function shouldTriggerRevelation(round: number): boolean {
  return [3, 8, 13, 18, 22].includes(round);
}

function checkGameOver(game: GameState): {isOver: boolean; winner?: string} {
  // Check if Mr X caught
  if (game.mrXCaughtBy) {
    return {isOver: true, winner: 'detectives'};
  }
  
  // Check if round 22 reached without capture
  if (game.currentRound === 22 && game.currentTurn === 0) {
    return {isOver: true, winner: 'mrx'};
  }
  
  // Check if Mr X has no legal moves
  if (game.currentTurn === 0 && !canMrXMove(game)) {
    return {isOver: true, winner: 'detectives'};
  }
  
  return {isOver: false};
}
```

### 6.4 PIN Protection (4-Digit, No Hashing)
```typescript
// db.ts - Store plain 4-digit PIN

interface GamePinData {
  gameId: UUID;
  mrxPin: string; // 4 digits, e.g., "1234"
  pinAttempts: number;
  lastPinAccessTime?: number; // timestamp for session timeout
}

// Store in SQLite (note: NO hashing for simplicity)
async function setGamePin(gameId: UUID, pin: string): Promise<void> {
  if (!/^\d{4}$/.test(pin)) throw new Error('PIN must be 4 digits');
  
  await executeSql(
    'UPDATE games SET mrxPin = ? WHERE gameId = ?',
    [pin, gameId]
  );
}

// Verify PIN attempt
async function verifyPin(gameId: UUID, pinAttempt: string): Promise<boolean> {
  const result = await executeSql(
    'SELECT mrxPin FROM games WHERE gameId = ?',
    [gameId]
  );
  
  if (result.rows.length === 0) return false;
  
  const storedPin = result.rows[0].mrxPin;
  return storedPin === pinAttempt;
}

// Session-based access (5-minute timeout)
async function unlockMrXData(gameId: UUID, pin: string): Promise<{
  unlocked: boolean;
  sessionToken?: string;
  expiresAt?: number;
}> {
  const verified = await verifyPin(gameId, pin);
  if (!verified) {
    // Log failed attempt
    await executeSql(
      'UPDATE games SET pinAttempts = pinAttempts + 1 WHERE gameId = ?',
      [gameId]
    );
    return {unlocked: false};
  }
  
  // Create session token (valid for 5 minutes)
  const sessionToken = generateUUID();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  
  // Store session (in-memory or temporary table)
  pinSessions.set(sessionToken, {gameId, expiresAt});
  
  return {unlocked: true, sessionToken, expiresAt};
}
```

---

## 7. TESTING STRATEGY

### 7.1 Unit Tests
```
Database Layer:
- CRUD operations for all entities
- Transaction atomicity
- Foreign key constraints

Game Logic:
- validateMove() with various inputs
- getConnectedStations() all transport types
- checkGameOver() all win conditions
- getNextTurn() round/turn progression
- shouldTriggerRevelation() correct rounds

Validators:
- validatePlayerColors() uniqueness
- validateStationOccupancy() no duplicates
- validatePinAttempt() correct/incorrect PINs
- validateRoundNumber() in range 1-22
```

### 7.2 Integration Tests
```
Game Flow:
1. Create game → Save to DB → Load game → Resume game
2. Add 5 detectives + 1 Mr X → Start game → Record first move
3. Complete 22-round game → Verify winner → Review moves
4. Test full move sequence: Mr X → Detective 1 → Detective 2 → ...
5. Test revelations at rounds 3, 8, 13, 18, 22
6. Test caught condition: move detective to Mr X location
7. Test double-move: use double-move ticket, record 2 moves

Edge Cases:
1. No legal moves for Mr X at station
2. Detective runs out of all ticket types
3. Two detectives try to occupy same station
4. PIN incorrect entry (lock after N attempts)
5. Game state corruption (database inconsistency)
6. Large move set (1000+ moves) performance
```

### 7.3 UI/UX Testing
```
Manual Testing Checklist:
- [ ] Create game with 1-5 detectives
- [ ] Assign colors and starting stations
- [ ] Start game and navigate to play screen
- [ ] Record Mr X move (hidden, no PIN)
- [ ] Record detective moves (visible)
- [ ] Verify ticket counts update
- [ ] Test move validation errors
- [ ] Trigger revelations at correct rounds
- [ ] Catch Mr X (detectives win)
- [ ] Complete round 22 (Mr X wins)
- [ ] Review finished game with replay
- [ ] Enter correct PIN for Mr X details
- [ ] Enter incorrect PIN (should fail)
- [ ] Delete game
- [ ] Load previous games

Performance:
- [ ] Load game list (10+ games): < 1s
- [ ] Load game with 200+ moves: < 2s
- [ ] Record move: < 500ms
- [ ] Replay game move-by-move: smooth

Accessibility:
- [ ] Button labels descriptive
- [ ] Forms usable with keyboard
- [ ] Text contrast meets WCAG AA
- [ ] Dark mode works correctly
```

---

## 8. DEPLOYMENT & MAINTENANCE

### 8.1 Build Process
```
Development:
expo start

Build APK (Android):
eas build --platform android

Build IPA (iOS):
eas build --platform ios

Production Config:
- Update version in app.json
- Clear sensitive data (test games, old data)
- Test on actual devices (iOS & Android)
- Performance profiling
```

### 8.2 Database Backups
```
Auto-Export (optional):
- Export all games as JSON monthly
- Store in app documents directory
- Allow manual export via settings

Restore:
- Import JSON game files
- Merge with existing SQLite DB
- Handle conflicts (duplicate gameIds)
```

### 8.3 Error Logging & Monitoring
```
Log Events:
- Database errors (queries, transactions)
- Move validation failures
- Game state inconsistencies
- PIN verification attempts
- App crashes

Storage:
- Keep last 100 log entries (in-memory)
- Optional: export logs as JSON for debugging
```

---

## 9. KNOWN CONSTRAINTS & TRADE-OFFS

| Constraint | Impact | Rationale |
|-----------|--------|-----------|
| Expo only (no bare) | Limited native modules | Simpler setup, easier maintenance |
| SQLite (no cloud) | Single-device only | Scope limitation, no backend needed |
| 4-digit PIN (no hash) | Lower security | Intended for local, friendly gameplay |
| No ORM (raw SQL) | Manual query writing | Lighter app, better performance |
| React Native Paper | Slightly larger bundle | Best UI/UX for this use case |
| No online sync | Can't play cross-device | Out of scope for complementary tool |

---

## 10. GLOSSARY & QUICK REFERENCE

| Term | Definition |
|------|-----------|
| **Move** | One player's single action (travel from one station to another) |
| **Round** | One complete turn cycle (Mr X + 1-5 detectives) |
| **Turn** | Individual player's turn within a round |
| **Revelation** | Mr X's location disclosed (rounds 3, 8, 13, 18, 22) |
| **Caught** | Detective lands on Mr X's station (detectives win) |
| **Black Ticket** | Secret ticket; hides transport type or allows ferry crossing |
| **Double-Move** | Special ticket; allows Mr X to move twice in same round |
| **Station** | Numbered location on London board (1-199) |
| **Taxi/Bus/Tube** | Colored transport types with different connection patterns |
| **Token** | Player piece (transparent for Mr X, colored for detectives) |

---

## QUICK START FOR IMPLEMENTATION

### Step 1: Initialize Project
```bash
npx create-expo-app scotland-yard-tracker --template
cd scotland-yard-tracker

npm install expo-sqlite@14 react-native-paper zustand expo-router date-fns uuid
```

### Step 2: Set Up Database
- Create `src/db/schema.ts` with table definitions
- Create `src/db/db.ts` with initialization logic
- Test DB connection on app startup

### Step 3: Define Types
- Create `src/types/` with all TypeScript interfaces
- Create `src/constants/stations.ts` with board graph data

### Step 4: Build Core Utilities
- `src/utils/board.ts` - station connections
- `src/utils/gameLogic.ts` - turn progression
- `src/utils/validators.ts` - move validation

### Step 5: Set Up Stores
- Create Zustand stores in `src/store/`
- Integrate with DB queries

### Step 6: Build UI (Phase by Phase)
- Home, New Game, Play, Review screens
- Components per spec

### Step 7: Test & Deploy
- Unit tests for core logic
- Integration tests for game flow
- Build and test on devices

---

**Document Version:** 1.0  
**Last Updated:** January 10, 2026  
**For:** Scotland Yard Complementary Tracker - React Native (Expo)
