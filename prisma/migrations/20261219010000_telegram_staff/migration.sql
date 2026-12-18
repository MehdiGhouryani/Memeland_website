ALTER TABLE "AdminUser" ADD COLUMN "telegramStaffId" TEXT;
CREATE UNIQUE INDEX "AdminUser_telegramStaffId_key" ON "AdminUser"("telegramStaffId");
