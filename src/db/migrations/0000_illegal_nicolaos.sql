CREATE TABLE `game_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game_id` integer NOT NULL,
	`event_type` text NOT NULL,
	`details` text,
	`created_at` text DEFAULT '2026-01-10T06:48:34.049Z' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `games` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'setup' NOT NULL,
	`current_round` integer DEFAULT 1 NOT NULL,
	`current_turn` integer DEFAULT 0 NOT NULL,
	`result` text,
	`mrx_pin` text,
	`notes` text,
	`created_at` text DEFAULT '2026-01-10T06:48:34.047Z' NOT NULL,
	`updated_at` text DEFAULT '2026-01-10T06:48:34.048Z' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `moves` (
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
	`created_at` text DEFAULT '2026-01-10T06:48:34.049Z' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `players` (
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
	`created_at` text DEFAULT '2026-01-10T06:48:34.049Z' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `revelations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`game_id` integer NOT NULL,
	`round` integer NOT NULL,
	`station` integer NOT NULL,
	`revelation_type` text NOT NULL,
	`created_at` text DEFAULT '2026-01-10T06:48:34.049Z' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
