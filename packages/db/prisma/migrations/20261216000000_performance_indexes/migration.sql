-- Indexes for the admin lists, dashboard counts and sidebar badges. Indexes only.
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");
CREATE INDEX "Order_paidAt_idx" ON "Order"("paidAt");
CREATE INDEX "KycDocument_status_createdAt_idx" ON "KycDocument"("status", "createdAt");
CREATE INDEX "Payment_status_createdAt_idx" ON "Payment"("status", "createdAt");
CREATE INDEX "Payment_createdAt_idx" ON "Payment"("createdAt");
CREATE INDEX "User_role_createdAt_idx" ON "User"("role", "createdAt");
CREATE INDEX "Lead_createdAt_idx" ON "Lead"("createdAt");
CREATE INDEX "Lead_source_idx" ON "Lead"("source");
CREATE INDEX "AuditLog_at_idx" ON "AuditLog"("at");
CREATE INDEX "Consultation_startsAt_createdAt_idx" ON "Consultation"("startsAt", "createdAt");
