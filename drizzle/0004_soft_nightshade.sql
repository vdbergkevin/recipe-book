CREATE TABLE `authors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`normalized_name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `authors_normalized_name_unique` ON `authors` (`normalized_name`);--> statement-breakpoint
CREATE TABLE `recipe_authors` (
	`recipe_id` integer NOT NULL,
	`author_id` integer NOT NULL,
	`sort_order` integer NOT NULL,
	PRIMARY KEY(`recipe_id`, `author_id`),
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `authors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `recipe_authors_author_id_idx` ON `recipe_authors` (`author_id`);--> statement-breakpoint
CREATE INDEX `recipe_authors_recipe_order_idx` ON `recipe_authors` (`recipe_id`,`sort_order`);--> statement-breakpoint
WITH RECURSIVE `split_authors` (`recipe_id`, `rest`, `author_name`, `sort_order`) AS (
	SELECT `id`, trim(`author`) || ',', '', -1
	FROM `recipes`
	WHERE trim(`author`) <> ''
	UNION ALL
	SELECT
		`recipe_id`,
		substr(`rest`, instr(`rest`, ',') + 1),
		trim(substr(`rest`, 1, instr(`rest`, ',') - 1)),
		`sort_order` + 1
	FROM `split_authors`
	WHERE instr(`rest`, ',') > 0
)
INSERT INTO `authors` (`name`, `normalized_name`)
SELECT `author_name`, lower(`author_name`)
FROM `split_authors`
WHERE `author_name` <> ''
GROUP BY lower(`author_name`);--> statement-breakpoint
WITH RECURSIVE `split_authors` (`recipe_id`, `rest`, `author_name`, `sort_order`) AS (
	SELECT `id`, trim(`author`) || ',', '', -1
	FROM `recipes`
	WHERE trim(`author`) <> ''
	UNION ALL
	SELECT
		`recipe_id`,
		substr(`rest`, instr(`rest`, ',') + 1),
		trim(substr(`rest`, 1, instr(`rest`, ',') - 1)),
		`sort_order` + 1
	FROM `split_authors`
	WHERE instr(`rest`, ',') > 0
)
INSERT OR IGNORE INTO `recipe_authors` (`recipe_id`, `author_id`, `sort_order`)
SELECT `split_authors`.`recipe_id`, `authors`.`id`, `split_authors`.`sort_order`
FROM `split_authors`
INNER JOIN `authors`
	ON `authors`.`normalized_name` = lower(`split_authors`.`author_name`)
WHERE `split_authors`.`author_name` <> '';--> statement-breakpoint
ALTER TABLE `recipes` DROP COLUMN `author`;
