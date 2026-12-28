-- AlterTable
ALTER TABLE "GameState" ADD COLUMN     "checksum" TEXT,
ADD COLUMN     "client" JSONB,
ADD COLUMN     "lastBatchId" UUID,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "snapshot" TEXT;

-- AlterTable
ALTER TABLE "Reservation" ALTER COLUMN "roomId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Player" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Construction" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "itemId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "readyDay" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Construction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Player_username_key" ON "Player"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Construction_hotelId_itemId_key" ON "Construction"("hotelId", "itemId");

-- AddForeignKey
ALTER TABLE "Construction" ADD CONSTRAINT "Construction_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

