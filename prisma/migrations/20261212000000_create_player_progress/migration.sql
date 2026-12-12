CREATE TABLE "PlayerProgress" (
    "userId" UUID NOT NULL,
    "gameId" TEXT NOT NULL,
    "bestScore" BIGINT NOT NULL,
    "completedLevels" TEXT[] NOT NULL,
    "starsByLevel" JSONB NOT NULL,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PlayerProgress_pkey" PRIMARY KEY ("userId", "gameId"),
    CONSTRAINT "PlayerProgress_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PlayerProgress_gameId_check"
        CHECK ("gameId" IN ('hexa-lines', 'hexa-fit', 'hexa-sort', 'hexa-merge')),
    CONSTRAINT "PlayerProgress_bestScore_check"
        CHECK ("bestScore" BETWEEN 0 AND 9007199254740991),
    CONSTRAINT "PlayerProgress_starsByLevel_check"
        CHECK (jsonb_typeof("starsByLevel") = 'object')
);
