import { boolean, date, decimal, index, int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const cleanopsRole = mysqlEnum("cleanopsRole", [
  "staff",
  "foreman",
  "district_manager",
  "operations_manager",
  "office_admin",
  "boss",
  "hr_safety_quality",
]);

export const staffProfiles = mysqlTable("staff_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").references(() => users.id, { onDelete: "set null" }),
  employeeCode: varchar("employeeCode", { length: 32 }).notNull().unique(),
  fullName: varchar("fullName", { length: 160 }).notNull(),
  role: cleanopsRole.notNull().default("staff"),
  district: varchar("district", { length: 80 }),
  phone: varchar("phone", { length: 40 }),
  hiredOn: date("hiredOn"),
  active: boolean("active").notNull().default(true),
  onboardingStatus: mysqlEnum("onboardingStatus", ["not_started", "in_progress", "completed"]).notNull().default("not_started"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ roleIdx: index("staff_role_idx").on(table.role), districtIdx: index("staff_district_idx").on(table.district) }));

export const clients = mysqlTable("clients", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  contactName: varchar("contactName", { length: 160 }),
  contactPhone: varchar("contactPhone", { length: 40 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  serviceScope: text("serviceScope"),
  requirements: text("requirements"),
  status: mysqlEnum("clientStatus", ["lead", "active", "renewal", "inactive"]).notNull().default("active"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const serviceLocations = mysqlTable("service_locations", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull().references(() => clients.id, { onDelete: "restrict" }),
  name: varchar("name", { length: 200 }).notNull(),
  address: text("address").notNull(),
  accessNotes: text("accessNotes"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ clientIdx: index("location_client_idx").on(table.clientId) }));

export const workTypes = mysqlTable("work_types", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  cadence: mysqlEnum("cadence", ["instant", "daily", "weekly", "monthly", "deep_cleaning"]).notNull().default("daily"),
  checklistTemplate: json("checklistTemplate"),
  active: boolean("active").notNull().default(true),
});

export const cleaningJobs = mysqlTable("cleaning_jobs", {
  id: int("id").autoincrement().primaryKey(),
  jobNumber: varchar("jobNumber", { length: 32 }).notNull().unique(),
  clientId: int("clientId").notNull().references(() => clients.id, { onDelete: "restrict" }),
  locationId: int("locationId").notNull().references(() => serviceLocations.id, { onDelete: "restrict" }),
  workTypeId: int("workTypeId").references(() => workTypes.id, { onDelete: "set null" }),
  assignedForemanId: int("assignedForemanId").references(() => staffProfiles.id, { onDelete: "set null" }),
  scheduledStart: timestamp("scheduledStart").notNull(),
  scheduledEnd: timestamp("scheduledEnd"),
  status: mysqlEnum("jobStatus", ["draft", "scheduled", "in_progress", "qc_pending", "completed", "cancelled"]).notNull().default("draft"),
  priority: mysqlEnum("jobPriority", ["low", "normal", "high", "urgent"]).notNull().default("normal"),
  isDeepCleaning: boolean("isDeepCleaning").notNull().default(false),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ statusDateIdx: index("job_status_date_idx").on(table.status, table.scheduledStart), clientIdx: index("job_client_idx").on(table.clientId) }));

export const attendanceRecords = mysqlTable("attendance_records", {
  id: int("id").autoincrement().primaryKey(),
  jobId: int("jobId").notNull().references(() => cleaningJobs.id, { onDelete: "cascade" }),
  staffId: int("staffId").notNull().references(() => staffProfiles.id, { onDelete: "restrict" }),
  checkInAt: timestamp("checkInAt"),
  checkOutAt: timestamp("checkOutAt"),
  checkInLat: decimal("checkInLat", { precision: 10, scale: 7 }),
  checkInLng: decimal("checkInLng", { precision: 10, scale: 7 }),
  anomaly: varchar("anomaly", { length: 180 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ jobIdx: index("attendance_job_idx").on(table.jobId), staffIdx: index("attendance_staff_idx").on(table.staffId) }));

export const fileRecords = mysqlTable("file_records", {
  id: int("id").autoincrement().primaryKey(),
  objectKey: varchar("objectKey", { length: 512 }).notNull(),
  stableUrl: varchar("stableUrl", { length: 700 }).notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  mimeType: varchar("mimeType", { length: 120 }),
  category: mysqlEnum("fileCategory", ["photo_before", "photo_during", "photo_after", "photo_issue", "site_inspection", "qc_report", "training_material", "onboarding", "other"]).notNull().default("other"),
  uploadedBy: int("uploadedBy").references(() => staffProfiles.id, { onDelete: "set null" }),
  jobId: int("jobId").references(() => cleaningJobs.id, { onDelete: "set null" }),
  locationId: int("locationId").references(() => serviceLocations.id, { onDelete: "set null" }),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ fileJobIdx: index("file_job_idx").on(table.jobId), fileLocationIdx: index("file_location_idx").on(table.locationId) }));

export const announcements = mysqlTable("announcements", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 220 }).notNull(),
  body: text("body").notNull(),
  category: mysqlEnum("announcementCategory", ["company_update", "regulation", "holiday", "urgent"]).notNull().default("company_update"),
  publishedBy: int("publishedBy").references(() => staffProfiles.id, { onDelete: "set null" }),
  publishedAt: timestamp("publishedAt"),
  readBy: json("readBy"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const trainingSessions = mysqlTable("training_sessions", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 220 }).notNull(),
  format: mysqlEnum("trainingFormat", ["individual", "group"]).notNull().default("group"),
  scheduledAt: timestamp("scheduledAt").notNull(),
  materialFileId: int("materialFileId").references(() => fileRecords.id, { onDelete: "set null" }),
  trainerId: int("trainerId").references(() => staffProfiles.id, { onDelete: "set null" }),
  feedbackSummary: text("feedbackSummary"),
  status: mysqlEnum("trainingStatus", ["planned", "open", "completed", "cancelled"]).notNull().default("planned"),
});

export const inventoryItems = mysqlTable("inventory_items", {
  id: int("id").autoincrement().primaryKey(),
  sku: varchar("sku", { length: 48 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  unit: varchar("unit", { length: 24 }).notNull(),
  quantityOnHand: decimal("quantityOnHand", { precision: 12, scale: 2 }).notNull().default("0"),
  safetyStock: decimal("safetyStock", { precision: 12, scale: 2 }).notNull().default("0"),
  locationName: varchar("locationName", { length: 120 }),
  active: boolean("active").notNull().default(true),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const purchaseOrders = mysqlTable("purchase_orders", {
  id: int("id").autoincrement().primaryKey(),
  orderNumber: varchar("orderNumber", { length: 32 }).notNull().unique(),
  supplierName: varchar("supplierName", { length: 200 }).notNull(),
  status: mysqlEnum("purchaseStatus", ["draft", "requested", "approved", "ordered", "received", "cancelled"]).notNull().default("draft"),
  requestedBy: int("requestedBy").references(() => staffProfiles.id, { onDelete: "set null" }),
  expectedDate: date("expectedDate"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const safetyChecks = mysqlTable("safety_checks", {
  id: int("id").autoincrement().primaryKey(),
  locationId: int("locationId").references(() => serviceLocations.id, { onDelete: "set null" }),
  title: varchar("title", { length: 220 }).notNull(),
  scheduledAt: timestamp("scheduledAt").notNull(),
  completedAt: timestamp("completedAt"),
  inspectorId: int("inspectorId").references(() => staffProfiles.id, { onDelete: "set null" }),
  result: mysqlEnum("safetyResult", ["planned", "passed", "issues_found", "overdue"]).notNull().default("planned"),
  correctiveAction: text("correctiveAction"),
  dueDate: date("dueDate"),
});

export const tenderProjects = mysqlTable("tender_projects", {
  id: int("id").autoincrement().primaryKey(),
  tenderNumber: varchar("tenderNumber", { length: 32 }).notNull().unique(),
  name: varchar("name", { length: 220 }).notNull(),
  clientName: varchar("clientName", { length: 200 }),
  status: mysqlEnum("tenderStatus", ["discovery", "requirements", "costing", "approval", "submitted", "won", "lost"]).notNull().default("discovery"),
  requirementList: json("requirementList"),
  materialList: json("materialList"),
  estimatedCost: decimal("estimatedCost", { precision: 14, scale: 2 }),
  targetMargin: decimal("targetMargin", { precision: 5, scale: 2 }),
  ownerId: int("ownerId").references(() => staffProfiles.id, { onDelete: "set null" }),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type StaffProfile = typeof staffProfiles.$inferSelect;
export type Client = typeof clients.$inferSelect;
export type CleaningJob = typeof cleaningJobs.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
