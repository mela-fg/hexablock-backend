BEGIN;

ALTER TABLE "User" ADD COLUMN "username" TEXT;

WITH existing_users AS (
    SELECT "id", row_number() OVER (ORDER BY "id") AS position
    FROM "User"
)
UPDATE "User" AS target
SET "username" = 'u' || lpad(to_hex(existing_users.position), 16, '0')
FROM existing_users
WHERE target."id" = existing_users."id";

ALTER TABLE "User"
    ALTER COLUMN "username" SET NOT NULL,
    ADD CONSTRAINT "User_username_format_check"
        CHECK ("username" COLLATE "C" ~ '^[a-z0-9_]{3,20}$');

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

COMMIT;
