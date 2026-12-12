CREATE TABLE "PlayerScore" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "gameId" TEXT NOT NULL,
    "levelId" TEXT,
    "score" BIGINT NOT NULL,
    "achievedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PlayerScore_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PlayerScore_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PlayerScore_gameId_check"
        CHECK ("gameId" IN ('hexa-lines', 'hexa-fit', 'hexa-sort', 'hexa-merge')),
    CONSTRAINT "PlayerScore_levelId_check" CHECK (btrim("levelId") <> ''),
    CONSTRAINT "PlayerScore_score_check" CHECK ("score" BETWEEN 0 AND 9007199254740991)
);

CREATE INDEX "PlayerScore_game_rank_idx"
    ON "PlayerScore" ("gameId", "score" DESC, "achievedAt", "id");
CREATE INDEX "PlayerScore_level_rank_idx"
    ON "PlayerScore" ("gameId", "levelId", "score" DESC, "achievedAt", "id");
