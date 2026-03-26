CREATE TABLE `invoices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`cryptocloud_invoice_id` text NOT NULL,
	`cryptocloud_uuid` text NOT NULL,
	`status` text DEFAULT 'created' NOT NULL,
	`amount_usd` text DEFAULT '10' NOT NULL,
	`payment_link` text NOT NULL,
	`currency` text,
	`created_at` integer NOT NULL,
	`paid_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_cryptocloud_invoice_id_unique` ON `invoices` (`cryptocloud_invoice_id`);--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'trial' NOT NULL,
	`trial_ends_at` integer,
	`current_period_start` integer,
	`current_period_end` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
