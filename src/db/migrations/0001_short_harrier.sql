PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_game_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game_id` integer NOT NULL,
	`event_type` text NOT NULL,
	`details` text,
	`created_at` text DEFAULT '2026-01-10T06:55:25.659Z' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_game_events`("id", "game_id", "event_type", "details", "created_at") SELECT "id", "game_id", "event_type", "details", "created_at" FROM `game_events`;--> statement-breakpoint
DROP TABLE `game_events`;--> statement-breakpoint
ALTER TABLE `__new_game_events` RENAME TO `game_events`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_games` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'setup' NOT NULL,
	`current_round` integer DEFAULT 1 NOT NULL,
	`current_turn` integer DEFAULT 0 NOT NULL,
	`result` text,
	`mrx_pin` text,
	`notes` text,
	`created_at` text DEFAULT '2026-01-10T06:55:25.658Z' NOT NULL,
	`updated_at` text DEFAULT '2026-01-10T06:55:25.658Z' NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_games`("id", "name", "status", "current_round", "current_turn", "result", "mrx_pin", "notes", "created_at", "updated_at") SELECT "id", "name", "status", "current_round", "current_turn", "result", "mrx_pin", "notes", "created_at", "updated_at" FROM `games`;--> statement-breakpoint
DROP TABLE `games`;--> statement-breakpoint
ALTER TABLE `__new_games` RENAME TO `games`;--> statement-breakpoint
CREATE TABLE `__new_moves` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game_id` integer NOT NULL,
	`player_id` integer NOT NULL,
	`round` integer NOT NULL,
	`turn` integer NOT NULL,
	`from_station` integer,
	`to_station` integer NOT NULL,
	`ticket_type` text NOT NULL,
	`is_revealed` integer DEFAULT false NOT NULL,
	`is_double_move` integer DEFAULT false NOT NULL,
	`is_revelation` integer DEFAULT false NOT NULL,
	`notes` text,
	`created_at` text DEFAULT '2026-01-10T06:55:25.659Z' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_moves`("id", "game_id", "player_id", "round", "turn", "from_station", "to_station", "ticket_type", "is_revealed", "is_double_move", "is_revelation", "notes", "created_at") SELECT "id", "game_id", "player_id", "round", "turn", "from_station", "to_station", "ticket_type", "is_revealed", "is_double_move", "is_revelation", "notes", "created_at" FROM `moves`;--> statement-breakpoint
DROP TABLE `moves`;--> statement-breakpoint
ALTER TABLE `__new_moves` RENAME TO `moves`;--> statement-breakpoint
CREATE TABLE `__new_players` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game_id` integer NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`color` text DEFAULT '',
	`current_station` integer,
	`is_bobby` integer DEFAULT false NOT NULL,
	`taxi_tickets` integer DEFAULT 0 NOT NULL,
	`bus_tickets` integer DEFAULT 0 NOT NULL,
	`underground_tickets` integer DEFAULT 0 NOT NULL,
	`black_tickets` integer DEFAULT 0 NOT NULL,
	`double_tickets` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT '2026-01-10T06:55:25.659Z' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_players`("id", "game_id", "name", "role", "color", "current_station", "is_bobby", "taxi_tickets", "bus_tickets", "underground_tickets", "black_tickets", "double_tickets", "created_at") SELECT "id", "game_id", "name", "role", "color", "current_station", "is_bobby", "taxi_tickets", "bus_tickets", "underground_tickets", "black_tickets", "double_tickets", "created_at" FROM `players`;--> statement-breakpoint
DROP TABLE `players`;--> statement-breakpoint
ALTER TABLE `__new_players` RENAME TO `players`;--> statement-breakpoint
CREATE TABLE `__new_revelations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game_id` integer NOT NULL,
	`round` integer NOT NULL,
	`station` integer NOT NULL,
	`revelation_type` text NOT NULL,
	`created_at` text DEFAULT '2026-01-10T06:55:25.659Z' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_revelations`("id", "game_id", "round", "station", "revelation_type", "created_at") SELECT "id", "game_id", "round", "station", "revelation_type", "created_at" FROM `revelations`;--> statement-breakpoint
DROP TABLE `revelations`;--> statement-breakpoint
ALTER TABLE `__new_revelations` RENAME TO `revelations`;