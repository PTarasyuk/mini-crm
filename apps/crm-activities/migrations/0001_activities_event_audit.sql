CREATE TABLE `processed_events` (
	`event_id` text PRIMARY KEY NOT NULL,
	`processed_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `activities` ADD `event_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `activities_event_id_unique` ON `activities` (`event_id`);