-- DropForeignKey
ALTER TABLE "AssetAct" DROP CONSTRAINT "AssetAct_deviceId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceEvent" DROP CONSTRAINT "DeviceEvent_deviceId_fkey";

-- DropIndex
DROP INDEX "AssetAct_createdByUserId_idx";

-- DropIndex
DROP INDEX "AssetAct_deviceId_idx";

-- DropIndex
DROP INDEX "Device_responsibleUserId_idx";

-- DropIndex
DROP INDEX "Device_status_idx";

-- DropIndex
DROP INDEX "DeviceEvent_actorUserId_idx";

-- DropIndex
DROP INDEX "DeviceEvent_assetActId_idx";

-- DropIndex
DROP INDEX "DeviceEvent_deviceId_idx";

-- DropIndex
DROP INDEX "DeviceEvent_documentId_idx";

-- DropIndex
DROP INDEX "Document_deviceId_idx";

-- AddForeignKey
ALTER TABLE "AssetAct" ADD CONSTRAINT "AssetAct_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceEvent" ADD CONSTRAINT "DeviceEvent_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
