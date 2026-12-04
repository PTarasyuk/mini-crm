CREATE TABLE `deals` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`amount` integer NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`stage` text DEFAULT 'NEW' NOT NULL,
	`close_reason` text,
	`closed_by_event_id` text,
	`closed_from_stage` text,
	`company_id` text NOT NULL,
	`contact_id` text,
	`version` integer DEFAULT 1 NOT NULL,
	`updated_at` text NOT NULL
);
