import { count, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { announcements, attendanceRecords, cleaningJobs, inventoryItems, safetyChecks } from "../drizzle/schema";

export async function getCleanOpsSummary() {
  const db = await getDb();
  if (!db) {
    return { available: false, jobs: 0, openAttendance: 0, lowStock: 0, safetyExceptions: 0, unreadAnnouncements: 0 };
  }

  const [jobs, openAttendance, lowStock, safetyExceptions, unreadAnnouncements] = await Promise.all([
    db.select({ value: count() }).from(cleaningJobs).where(sql`${cleaningJobs.status} in ('scheduled', 'in_progress', 'qc_pending')`),
    db.select({ value: count() }).from(attendanceRecords).where(sql`${attendanceRecords.checkInAt} is not null and ${attendanceRecords.checkOutAt} is null`),
    db.select({ value: count() }).from(inventoryItems).where(sql`${inventoryItems.quantityOnHand} <= ${inventoryItems.safetyStock}`),
    db.select({ value: count() }).from(safetyChecks).where(eq(safetyChecks.result, "issues_found")),
    db.select({ value: count() }).from(announcements).where(eq(announcements.active, true)),
  ]);

  return {
    available: true,
    jobs: Number(jobs[0]?.value ?? 0),
    openAttendance: Number(openAttendance[0]?.value ?? 0),
    lowStock: Number(lowStock[0]?.value ?? 0),
    safetyExceptions: Number(safetyExceptions[0]?.value ?? 0),
    unreadAnnouncements: Number(unreadAnnouncements[0]?.value ?? 0),
  };
}
