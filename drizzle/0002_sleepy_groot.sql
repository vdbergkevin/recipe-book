CREATE TABLE `recipe_links` (
	`recipe_id` integer NOT NULL,
	`related_recipe_id` integer NOT NULL,
	PRIMARY KEY(`recipe_id`, `related_recipe_id`),
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`related_recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `recipe_links_related_recipe_id_idx` ON `recipe_links` (`related_recipe_id`);--> statement-breakpoint
ALTER TABLE `ingredients` ADD `optional` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `recipes` ADD `author` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `recipes` ADD `cuisine` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `recipes` ADD `country_code` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `recipes` ADD `servings_count` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
UPDATE `recipes`
SET `servings_count` = CAST(`servings` AS integer)
WHERE CAST(`servings` AS integer) > 0;
