CREATE TABLE `announcements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(220) NOT NULL,
	`body` text NOT NULL,
	`announcementCategory` enum('company_update','regulation','holiday','urgent') NOT NULL DEFAULT 'company_update',
	`publishedBy` int,
	`publishedAt` timestamp,
	`readBy` json,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `announcements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `attendance_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jobId` int NOT NULL,
	`staffId` int NOT NULL,
	`checkInAt` timestamp,
	`checkOutAt` timestamp,
	`checkInLat` decimal(10,7),
	`checkInLng` decimal(10,7),
	`anomaly` varchar(180),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendance_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cleaning_jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jobNumber` varchar(32) NOT NULL,
	`clientId` int NOT NULL,
	`locationId` int NOT NULL,
	`workTypeId` int,
	`assignedForemanId` int,
	`scheduledStart` timestamp NOT NULL,
	`scheduledEnd` timestamp,
	`jobStatus` enum('draft','scheduled','in_progress','qc_pending','completed','cancelled') NOT NULL DEFAULT 'draft',
	`jobPriority` enum('low','normal','high','urgent') NOT NULL DEFAULT 'normal',
	`isDeepCleaning` boolean NOT NULL DEFAULT false,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cleaning_jobs_id` PRIMARY KEY(`id`),
	CONSTRAINT `cleaning_jobs_jobNumber_unique` UNIQUE(`jobNumber`)
);
--> statement-breakpoint
CREATE TABLE `clients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(32) NOT NULL,
	`name` varchar(200) NOT NULL,
	`contactName` varchar(160),
	`contactPhone` varchar(40),
	`contactEmail` varchar(320),
	`serviceScope` text,
	`requirements` text,
	`clientStatus` enum('lead','active','renewal','inactive') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clients_id` PRIMARY KEY(`id`),
	CONSTRAINT `clients_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `file_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`objectKey` varchar(512) NOT NULL,
	`stableUrl` varchar(700) NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`mimeType` varchar(120),
	`fileCategory` enum('photo_before','photo_during','photo_after','photo_issue','site_inspection','qc_report','training_material','onboarding','other') NOT NULL DEFAULT 'other',
	`uploadedBy` int,
	`jobId` int,
	`locationId` int,
	`deletedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `file_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inventory_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sku` varchar(48) NOT NULL,
	`name` varchar(200) NOT NULL,
	`unit` varchar(24) NOT NULL,
	`quantityOnHand` decimal(12,2) NOT NULL DEFAULT '0',
	`safetyStock` decimal(12,2) NOT NULL DEFAULT '0',
	`locationName` varchar(120),
	`active` boolean NOT NULL DEFAULT true,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_items_id` PRIMARY KEY(`id`),
	CONSTRAINT `inventory_items_sku_unique` UNIQUE(`sku`)
);
--> statement-breakpoint
CREATE TABLE `purchase_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderNumber` varchar(32) NOT NULL,
	`supplierName` varchar(200) NOT NULL,
	`purchaseStatus` enum('draft','requested','approved','ordered','received','cancelled') NOT NULL DEFAULT 'draft',
	`requestedBy` int,
	`expectedDate` date,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `purchase_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `purchase_orders_orderNumber_unique` UNIQUE(`orderNumber`)
);
--> statement-breakpoint
CREATE TABLE `safety_checks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`locationId` int,
	`title` varchar(220) NOT NULL,
	`scheduledAt` timestamp NOT NULL,
	`completedAt` timestamp,
	`inspectorId` int,
	`safetyResult` enum('planned','passed','issues_found','overdue') NOT NULL DEFAULT 'planned',
	`correctiveAction` text,
	`dueDate` date,
	CONSTRAINT `safety_checks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `service_locations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientId` int NOT NULL,
	`name` varchar(200) NOT NULL,
	`address` text NOT NULL,
	`accessNotes` text,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `service_locations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `staff_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`employeeCode` varchar(32) NOT NULL,
	`fullName` varchar(160) NOT NULL,
	`cleanopsRole` enum('staff','foreman','district_manager','operations_manager','office_admin','boss','hr_safety_quality') NOT NULL DEFAULT 'staff',
	`district` varchar(80),
	`phone` varchar(40),
	`hiredOn` date,
	`active` boolean NOT NULL DEFAULT true,
	`onboardingStatus` enum('not_started','in_progress','completed') NOT NULL DEFAULT 'not_started',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `staff_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `staff_profiles_employeeCode_unique` UNIQUE(`employeeCode`)
);
--> statement-breakpoint
CREATE TABLE `tender_projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tenderNumber` varchar(32) NOT NULL,
	`name` varchar(220) NOT NULL,
	`clientName` varchar(200),
	`tenderStatus` enum('discovery','requirements','costing','approval','submitted','won','lost') NOT NULL DEFAULT 'discovery',
	`requirementList` json,
	`materialList` json,
	`estimatedCost` decimal(14,2),
	`targetMargin` decimal(5,2),
	`ownerId` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tender_projects_id` PRIMARY KEY(`id`),
	CONSTRAINT `tender_projects_tenderNumber_unique` UNIQUE(`tenderNumber`)
);
--> statement-breakpoint
CREATE TABLE `training_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(220) NOT NULL,
	`trainingFormat` enum('individual','group') NOT NULL DEFAULT 'group',
	`scheduledAt` timestamp NOT NULL,
	`materialFileId` int,
	`trainerId` int,
	`feedbackSummary` text,
	`trainingStatus` enum('planned','open','completed','cancelled') NOT NULL DEFAULT 'planned',
	CONSTRAINT `training_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `work_types` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`cadence` enum('instant','daily','weekly','monthly','deep_cleaning') NOT NULL DEFAULT 'daily',
	`checklistTemplate` json,
	`active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `work_types_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `announcements` ADD CONSTRAINT `announcements_publishedBy_staff_profiles_id_fk` FOREIGN KEY (`publishedBy`) REFERENCES `staff_profiles`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendance_records` ADD CONSTRAINT `attendance_records_jobId_cleaning_jobs_id_fk` FOREIGN KEY (`jobId`) REFERENCES `cleaning_jobs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendance_records` ADD CONSTRAINT `attendance_records_staffId_staff_profiles_id_fk` FOREIGN KEY (`staffId`) REFERENCES `staff_profiles`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cleaning_jobs` ADD CONSTRAINT `cleaning_jobs_clientId_clients_id_fk` FOREIGN KEY (`clientId`) REFERENCES `clients`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cleaning_jobs` ADD CONSTRAINT `cleaning_jobs_locationId_service_locations_id_fk` FOREIGN KEY (`locationId`) REFERENCES `service_locations`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cleaning_jobs` ADD CONSTRAINT `cleaning_jobs_workTypeId_work_types_id_fk` FOREIGN KEY (`workTypeId`) REFERENCES `work_types`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cleaning_jobs` ADD CONSTRAINT `cleaning_jobs_assignedForemanId_staff_profiles_id_fk` FOREIGN KEY (`assignedForemanId`) REFERENCES `staff_profiles`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `file_records` ADD CONSTRAINT `file_records_uploadedBy_staff_profiles_id_fk` FOREIGN KEY (`uploadedBy`) REFERENCES `staff_profiles`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `file_records` ADD CONSTRAINT `file_records_jobId_cleaning_jobs_id_fk` FOREIGN KEY (`jobId`) REFERENCES `cleaning_jobs`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `file_records` ADD CONSTRAINT `file_records_locationId_service_locations_id_fk` FOREIGN KEY (`locationId`) REFERENCES `service_locations`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_requestedBy_staff_profiles_id_fk` FOREIGN KEY (`requestedBy`) REFERENCES `staff_profiles`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `safety_checks` ADD CONSTRAINT `safety_checks_locationId_service_locations_id_fk` FOREIGN KEY (`locationId`) REFERENCES `service_locations`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `safety_checks` ADD CONSTRAINT `safety_checks_inspectorId_staff_profiles_id_fk` FOREIGN KEY (`inspectorId`) REFERENCES `staff_profiles`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `service_locations` ADD CONSTRAINT `service_locations_clientId_clients_id_fk` FOREIGN KEY (`clientId`) REFERENCES `clients`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `staff_profiles` ADD CONSTRAINT `staff_profiles_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tender_projects` ADD CONSTRAINT `tender_projects_ownerId_staff_profiles_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `staff_profiles`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `training_sessions` ADD CONSTRAINT `training_sessions_materialFileId_file_records_id_fk` FOREIGN KEY (`materialFileId`) REFERENCES `file_records`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `training_sessions` ADD CONSTRAINT `training_sessions_trainerId_staff_profiles_id_fk` FOREIGN KEY (`trainerId`) REFERENCES `staff_profiles`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `attendance_job_idx` ON `attendance_records` (`jobId`);--> statement-breakpoint
CREATE INDEX `attendance_staff_idx` ON `attendance_records` (`staffId`);--> statement-breakpoint
CREATE INDEX `job_status_date_idx` ON `cleaning_jobs` (`jobStatus`,`scheduledStart`);--> statement-breakpoint
CREATE INDEX `job_client_idx` ON `cleaning_jobs` (`clientId`);--> statement-breakpoint
CREATE INDEX `file_job_idx` ON `file_records` (`jobId`);--> statement-breakpoint
CREATE INDEX `file_location_idx` ON `file_records` (`locationId`);--> statement-breakpoint
CREATE INDEX `location_client_idx` ON `service_locations` (`clientId`);--> statement-breakpoint
CREATE INDEX `staff_role_idx` ON `staff_profiles` (`cleanopsRole`);--> statement-breakpoint
CREATE INDEX `staff_district_idx` ON `staff_profiles` (`district`);