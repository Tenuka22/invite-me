ALTER TABLE `event` ADD `owner_side` integer;--> statement-breakpoint
ALTER TABLE `event_admin` ADD `side` integer;--> statement-breakpoint
ALTER TABLE `party` ADD `invited_by` text;--> statement-breakpoint
ALTER TABLE `party` ADD `side` integer;--> statement-breakpoint
ALTER TABLE `party` ADD `relation` text;--> statement-breakpoint
ALTER TABLE `party` ADD `married` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `party` ADD `members` text;--> statement-breakpoint
ALTER TABLE `party` ADD `offline` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `party` ADD `rsvp_by` text;