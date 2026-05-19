ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'RESPONSIBLE';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'MANAGEMENT';

CREATE TYPE "DeviceLifecycleStatus" AS ENUM ('IN_STOCK', 'ASSIGNED', 'IN_REPAIR', 'RETIRED');
CREATE TYPE "DeviceEventType" AS ENUM ('CREATED', 'UPDATED', 'STATUS_CHANGED', 'TRANSFERRED', 'DOCUMENT_LINKED', 'ACT_CREATED', 'RETIRED');

ALTER TABLE "Device"
ADD COLUMN "status" "DeviceLifecycleStatus" NOT NULL DEFAULT 'IN_STOCK',
ADD COLUMN "notes" TEXT,
ADD COLUMN "acquiredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "retiredAt" TIMESTAMP(3),
ADD COLUMN "responsibleUserId" INTEGER;

ALTER TABLE "Document"
ADD COLUMN "deviceId" INTEGER,
ADD COLUMN "filePath" TEXT;

CREATE TABLE "AssetAct" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "createdByUserId" INTEGER,
    "title" TEXT NOT NULL,
    "actType" TEXT NOT NULL DEFAULT 'TRANSFER',
    "location" TEXT,
    "notes" TEXT,
    "fromResponsibleId" INTEGER,
    "toResponsibleId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssetAct_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DeviceEvent" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "actorUserId" INTEGER,
    "type" "DeviceEventType" NOT NULL,
    "title" TEXT NOT NULL,
    "details" TEXT,
    "fromStatus" "DeviceLifecycleStatus",
    "toStatus" "DeviceLifecycleStatus",
    "fromResponsibleId" INTEGER,
    "toResponsibleId" INTEGER,
    "documentId" INTEGER,
    "assetActId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeviceEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Device_status_idx" ON "Device"("status");
CREATE INDEX "Device_responsibleUserId_idx" ON "Device"("responsibleUserId");
CREATE INDEX "Document_deviceId_idx" ON "Document"("deviceId");
CREATE INDEX "AssetAct_deviceId_idx" ON "AssetAct"("deviceId");
CREATE INDEX "AssetAct_createdByUserId_idx" ON "AssetAct"("createdByUserId");
CREATE INDEX "DeviceEvent_deviceId_idx" ON "DeviceEvent"("deviceId");
CREATE INDEX "DeviceEvent_actorUserId_idx" ON "DeviceEvent"("actorUserId");
CREATE INDEX "DeviceEvent_documentId_idx" ON "DeviceEvent"("documentId");
CREATE INDEX "DeviceEvent_assetActId_idx" ON "DeviceEvent"("assetActId");

ALTER TABLE "Device" ADD CONSTRAINT "Device_responsibleUserId_fkey" FOREIGN KEY ("responsibleUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Document" ADD CONSTRAINT "Document_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AssetAct" ADD CONSTRAINT "AssetAct_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AssetAct" ADD CONSTRAINT "AssetAct_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DeviceEvent" ADD CONSTRAINT "DeviceEvent_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeviceEvent" ADD CONSTRAINT "DeviceEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DeviceEvent" ADD CONSTRAINT "DeviceEvent_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DeviceEvent" ADD CONSTRAINT "DeviceEvent_assetActId_fkey" FOREIGN KEY ("assetActId") REFERENCES "AssetAct"("id") ON DELETE SET NULL ON UPDATE CASCADE;