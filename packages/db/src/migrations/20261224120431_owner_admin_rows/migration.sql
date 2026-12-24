-- An owner is whoever hosts the invitation's client. `event_admin` holds partners only, but the first
-- invitations were backfilled with a row for their owner, who then showed up a second time as a partner.
DELETE FROM `event_admin`
WHERE EXISTS (
	SELECT 1 FROM `event`
	JOIN `client` ON `client`.`id` = `event`.`client_id`
	WHERE `event`.`id` = `event_admin`.`event_id` AND `client`.`user_id` = `event_admin`.`user_id`
);
