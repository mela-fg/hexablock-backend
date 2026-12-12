CREATE TABLE "GameLevel" (
    "gameId" TEXT NOT NULL,
    "levelId" TEXT NOT NULL,
    "version" BIGINT NOT NULL,
    "definition" JSONB NOT NULL,

    CONSTRAINT "GameLevel_pkey" PRIMARY KEY ("gameId", "levelId"),
    CONSTRAINT "GameLevel_gameId_check"
        CHECK ("gameId" IN ('hexa-lines', 'hexa-fit', 'hexa-sort', 'hexa-merge')),
    CONSTRAINT "GameLevel_levelId_check" CHECK (btrim("levelId") <> ''),
    CONSTRAINT "GameLevel_version_check" CHECK ("version" BETWEEN 1 AND 9007199254740991),
    CONSTRAINT "GameLevel_definition_check" CHECK (jsonb_typeof("definition") = 'object')
);
