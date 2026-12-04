CREATE TABLE `outbox_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`target_queue` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_attempt_at` text,
	`lease_until` text,
	`lease_token` text,
	FOREIGN KEY (`event_id`) REFERENCES `outbox_events`(`event_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_deliveries_event_queue_unique` ON `outbox_deliveries` (`event_id`,`target_queue`);--> statement-breakpoint
CREATE TABLE `outbox_events` (
	`event_id` text PRIMARY KEY NOT NULL,
	`event_type` text NOT NULL,
	`schema_version` integer NOT NULL,
	`aggregate_type` text NOT NULL,
	`aggregate_id` text NOT NULL,
	`entity_version` integer NOT NULL,
	`occurred_at` text NOT NULL,
	`correlation_id` text NOT NULL,
	`payload` text NOT NULL,
	`transition_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_events_transition_key_unique` ON `outbox_events` (`transition_key`);