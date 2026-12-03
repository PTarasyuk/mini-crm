CREATE TABLE `activities` (
	`id` text PRIMARY KEY NOT NULL,
	`company_id` text NOT NULL,
	`deal_id` text,
	`type` text NOT NULL,
	`body` text NOT NULL,
	`is_completed` integer DEFAULT false NOT NULL,
	`due_at` text,
	`created_at` text NOT NULL
);
