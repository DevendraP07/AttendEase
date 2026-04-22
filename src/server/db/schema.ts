import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

// ─────────────────────────────────────────────
// ENUMS
// ─────────────────────────────────────────────
export const userRoleEnum = pgEnum("user_role", ["teacher", "student"]);
export const sessionTypeEnum = pgEnum("session_type", [
	"lecture",
	"lab",
	"tutorial",
]);
export const sessionStatusEnum = pgEnum("session_status", ["open", "closed"]);
export const attendanceStatusEnum = pgEnum("attendance_status", [
	"present",
	"absent",
	"late",
]);
export const attendanceMethodEnum = pgEnum("attendance_method", [
	"manual",
	"qr",
	"biometric",
]);
export const notificationTypeEnum = pgEnum("notification_type", [
	"absence",
	"low_attendance",
	"announcement",
	"query",
	"system",
]);
export const queryStatusEnum = pgEnum("query_status", ["pending", "resolved"]);
export const discrepancyStatusEnum = pgEnum("discrepancy_status", [
	"pending",
	"resolved",
]);

// ─────────────────────────────────────────────
// BETTER AUTH TABLES — DO NOT RENAME
// ─────────────────────────────────────────────
export const user = pgTable("user", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("email_verified")
		.$defaultFn(() => false)
		.notNull(),
	image: text("image"),
	createdAt: timestamp("created_at")
		.$defaultFn(() => new Date())
		.notNull(),
	updatedAt: timestamp("updated_at")
		.$defaultFn(() => new Date())
		.notNull(),
	// AttendEase extras
	role: userRoleEnum("role").notNull().default("student"),
	employeeId: text("employee_id"),
	enrollmentId: text("enrollment_id"),
	phone: text("phone"),
	department: text("department"),
	isActive: boolean("is_active")
		.$defaultFn(() => true)
		.notNull(),
	deletedAt: timestamp("deleted_at"),
});

export const session = pgTable("session", {
	id: text("id").primaryKey(),
	expiresAt: timestamp("expires_at").notNull(),
	token: text("token").notNull().unique(),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
	id: text("id").primaryKey(),
	accountId: text("account_id").notNull(),
	providerId: text("provider_id").notNull(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: timestamp("access_token_expires_at"),
	refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
	scope: text("scope"),
	password: text("password"),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
	id: text("id").primaryKey(),
	identifier: text("identifier").notNull(),
	value: text("value").notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	createdAt: timestamp("created_at").$defaultFn(() => new Date()),
	updatedAt: timestamp("updated_at").$defaultFn(() => new Date()),
});

// ─────────────────────────────────────────────
// CLASS
// ─────────────────────────────────────────────
export const classTable = pgTable(
	"class",
	{
		id: text("id").primaryKey(),
		teacherId: text("teacher_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		name: text("name").notNull(),
		subject: text("subject").notNull(),
		section: text("section"),
		department: text("department"),
		/** JSON: [{ day: "Monday", startTime: "09:00", endTime: "10:00" }] */
		schedule: text("schedule"),
		lowAttendanceThreshold: integer("low_attendance_threshold")
			.notNull()
			.default(75),
		isActive: boolean("is_active")
			.$defaultFn(() => true)
			.notNull(),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [index("class_teacher_idx").on(t.teacherId)],
);

// ─────────────────────────────────────────────
// ENROLLMENT — student ↔ class
// ─────────────────────────────────────────────
export const enrollment = pgTable(
	"enrollment",
	{
		id: text("id").primaryKey(),
		classId: text("class_id")
			.notNull()
			.references(() => classTable.id, { onDelete: "cascade" }),
		studentId: text("student_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		enrolledAt: timestamp("enrolled_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [
		index("enrollment_class_idx").on(t.classId),
		index("enrollment_student_idx").on(t.studentId),
	],
);

// ─────────────────────────────────────────────
// ATTENDANCE SESSION
// ─────────────────────────────────────────────
export const attendanceSession = pgTable(
	"attendance_session",
	{
		id: text("id").primaryKey(),
		classId: text("class_id")
			.notNull()
			.references(() => classTable.id, { onDelete: "cascade" }),
		teacherId: text("teacher_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		/** YYYY-MM-DD */
		date: text("date").notNull(),
		sessionType: sessionTypeEnum("session_type").notNull().default("lecture"),
		status: sessionStatusEnum("status").notNull().default("open"),
		/** Short code for QR attendance */
		qrCode: text("qr_code"),
		topic: text("topic"),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [
		index("att_session_class_idx").on(t.classId),
		index("att_session_date_idx").on(t.date),
	],
);

// ─────────────────────────────────────────────
// ATTENDANCE RECORD
// ─────────────────────────────────────────────
export const attendance = pgTable(
	"attendance",
	{
		id: text("id").primaryKey(),
		sessionId: text("session_id")
			.notNull()
			.references(() => attendanceSession.id, { onDelete: "cascade" }),
		studentId: text("student_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		classId: text("class_id")
			.notNull()
			.references(() => classTable.id, { onDelete: "cascade" }),
		status: attendanceStatusEnum("status").notNull().default("absent"),
		method: attendanceMethodEnum("method").notNull().default("manual"),
		markedAt: timestamp("marked_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedBy: text("updated_by").references(() => user.id),
	},
	(t) => [
		index("attendance_session_idx").on(t.sessionId),
		index("attendance_student_idx").on(t.studentId),
		index("attendance_class_idx").on(t.classId),
	],
);

// ─────────────────────────────────────────────
// NOTIFICATION
// ─────────────────────────────────────────────
export const notification = pgTable(
	"notification",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		type: notificationTypeEnum("type").notNull().default("system"),
		title: text("title").notNull(),
		message: text("message").notNull(),
		entityId: text("entity_id"),
		isRead: boolean("is_read")
			.$defaultFn(() => false)
			.notNull(),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		readAt: timestamp("read_at"),
	},
	(t) => [
		index("notification_user_idx").on(t.userId),
		index("notification_read_idx").on(t.userId, t.isRead),
	],
);

// ─────────────────────────────────────────────
// QUERY — student → teacher
// ─────────────────────────────────────────────
export const query = pgTable(
	"query",
	{
		id: text("id").primaryKey(),
		studentId: text("student_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		teacherId: text("teacher_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		classId: text("class_id")
			.notNull()
			.references(() => classTable.id, { onDelete: "cascade" }),
		subject: text("subject").notNull(),
		description: text("description").notNull(),
		attachment: text("attachment"),
		status: queryStatusEnum("status").notNull().default("pending"),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [
		index("query_student_idx").on(t.studentId),
		index("query_teacher_idx").on(t.teacherId),
	],
);

// ─────────────────────────────────────────────
// QUERY REPLY
// ─────────────────────────────────────────────
export const queryReply = pgTable(
	"query_reply",
	{
		id: text("id").primaryKey(),
		queryId: text("query_id")
			.notNull()
			.references(() => query.id, { onDelete: "cascade" }),
		senderId: text("sender_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		message: text("message").notNull(),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [index("reply_query_idx").on(t.queryId)],
);

// ─────────────────────────────────────────────
// DISCREPANCY — student disputes attendance
// ─────────────────────────────────────────────
export const discrepancy = pgTable(
	"discrepancy",
	{
		id: text("id").primaryKey(),
		studentId: text("student_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		teacherId: text("teacher_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		sessionId: text("session_id")
			.notNull()
			.references(() => attendanceSession.id, { onDelete: "cascade" }),
		classId: text("class_id")
			.notNull()
			.references(() => classTable.id, { onDelete: "cascade" }),
		reason: text("reason").notNull(),
		status: discrepancyStatusEnum("status").notNull().default("pending"),
		resolution: text("resolution"),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [
		index("discrepancy_student_idx").on(t.studentId),
		index("discrepancy_teacher_idx").on(t.teacherId),
	],
);

// ─────────────────────────────────────────────
// ANNOUNCEMENT
// ─────────────────────────────────────────────
export const announcement = pgTable(
	"announcement",
	{
		id: text("id").primaryKey(),
		teacherId: text("teacher_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		classId: text("class_id")
			.notNull()
			.references(() => classTable.id, { onDelete: "cascade" }),
		title: text("title").notNull(),
		content: text("content").notNull(),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [index("announcement_class_idx").on(t.classId)],
);

// ─────────────────────────────────────────────
// RELATIONS
// ─────────────────────────────────────────────
export const userRelations = relations(user, ({ many }) => ({
	account: many(account),
	session: many(session),
	taughtClasses: many(classTable, { relationName: "teacherClasses" }),
	enrollments: many(enrollment),
	teacherSessions: many(attendanceSession, { relationName: "teacherSessions" }),
	attendances: many(attendance, { relationName: "studentAttendances" }),
	notifications: many(notification),
	studentQueries: many(query, { relationName: "studentQueries" }),
	teacherQueries: many(query, { relationName: "teacherQueries" }),
	queryReplies: many(queryReply),
	studentDiscrepancies: many(discrepancy, {
		relationName: "studentDiscrepancies",
	}),
	teacherDiscrepancies: many(discrepancy, {
		relationName: "teacherDiscrepancies",
	}),
	announcements: many(announcement),
}));

export const accountRelations = relations(account, ({ one }) => ({
	user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
	user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const classRelations = relations(classTable, ({ one, many }) => ({
	teacher: one(user, {
		fields: [classTable.teacherId],
		references: [user.id],
		relationName: "teacherClasses",
	}),
	enrollments: many(enrollment),
	sessions: many(attendanceSession),
	attendances: many(attendance),
	queries: many(query),
	discrepancies: many(discrepancy),
	announcements: many(announcement),
}));

export const enrollmentRelations = relations(enrollment, ({ one }) => ({
	class: one(classTable, {
		fields: [enrollment.classId],
		references: [classTable.id],
	}),
	student: one(user, { fields: [enrollment.studentId], references: [user.id] }),
}));

export const attendanceSessionRelations = relations(
	attendanceSession,
	({ one, many }) => ({
		class: one(classTable, {
			fields: [attendanceSession.classId],
			references: [classTable.id],
		}),
		teacher: one(user, {
			fields: [attendanceSession.teacherId],
			references: [user.id],
			relationName: "teacherSessions",
		}),
		attendances: many(attendance),
		discrepancies: many(discrepancy),
	}),
);

export const attendanceRelations = relations(attendance, ({ one }) => ({
	session: one(attendanceSession, {
		fields: [attendance.sessionId],
		references: [attendanceSession.id],
	}),
	student: one(user, {
		fields: [attendance.studentId],
		references: [user.id],
		relationName: "studentAttendances",
	}),
	class: one(classTable, {
		fields: [attendance.classId],
		references: [classTable.id],
	}),
	updatedByUser: one(user, {
		fields: [attendance.updatedBy],
		references: [user.id],
	}),
}));

export const notificationRelations = relations(notification, ({ one }) => ({
	user: one(user, { fields: [notification.userId], references: [user.id] }),
}));

export const queryRelations = relations(query, ({ one, many }) => ({
	student: one(user, {
		fields: [query.studentId],
		references: [user.id],
		relationName: "studentQueries",
	}),
	teacher: one(user, {
		fields: [query.teacherId],
		references: [user.id],
		relationName: "teacherQueries",
	}),
	class: one(classTable, {
		fields: [query.classId],
		references: [classTable.id],
	}),
	replies: many(queryReply),
}));

export const queryReplyRelations = relations(queryReply, ({ one }) => ({
	query: one(query, { fields: [queryReply.queryId], references: [query.id] }),
	sender: one(user, { fields: [queryReply.senderId], references: [user.id] }),
}));

export const discrepancyRelations = relations(discrepancy, ({ one }) => ({
	student: one(user, {
		fields: [discrepancy.studentId],
		references: [user.id],
		relationName: "studentDiscrepancies",
	}),
	teacher: one(user, {
		fields: [discrepancy.teacherId],
		references: [user.id],
		relationName: "teacherDiscrepancies",
	}),
	session: one(attendanceSession, {
		fields: [discrepancy.sessionId],
		references: [attendanceSession.id],
	}),
	class: one(classTable, {
		fields: [discrepancy.classId],
		references: [classTable.id],
	}),
}));

export const announcementRelations = relations(announcement, ({ one }) => ({
	teacher: one(user, {
		fields: [announcement.teacherId],
		references: [user.id],
	}),
	class: one(classTable, {
		fields: [announcement.classId],
		references: [classTable.id],
	}),
}));
