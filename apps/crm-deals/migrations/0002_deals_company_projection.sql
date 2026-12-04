CREATE TABLE `company_projection` (
	`company_id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`entity_version` integer NOT NULL,
	`processed_event_id` text
);
