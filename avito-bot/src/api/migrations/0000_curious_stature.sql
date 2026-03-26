CREATE TABLE `dialogs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`listing_id` text NOT NULL,
	`chat_id` text NOT NULL,
	`counterpart_id` text NOT NULL,
	`counterpart_name` text DEFAULT 'Покупатель' NOT NULL,
	`last_message_at` integer,
	`last_message_text` text DEFAULT '' NOT NULL,
	`unread_count` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dialogs_chat_id_unique` ON `dialogs` (`chat_id`);--> statement-breakpoint
CREATE TABLE `listings_config` (
	`listing_id` text PRIMARY KEY NOT NULL,
	`listing_title` text DEFAULT '' NOT NULL,
	`listing_price` text DEFAULT '' NOT NULL,
	`listing_category` text DEFAULT '' NOT NULL,
	`scenario_prompt` text DEFAULT '' NOT NULL,
	`is_active` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dialog_id` integer NOT NULL,
	`avito_message_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `messages_avito_message_id_unique` ON `messages` (`avito_message_id`);--> statement-breakpoint
CREATE TABLE `poll_state` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`last_polled_at` integer,
	`status` text DEFAULT 'idle' NOT NULL,
	`last_error` text
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
