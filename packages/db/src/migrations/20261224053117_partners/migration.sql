ALTER TABLE `event` ADD `rev` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `event` ADD `partner_invite` text;--> statement-breakpoint
ALTER TABLE `event` ADD `partner_invite_expires_at` integer;