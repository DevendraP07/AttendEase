import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
	attendance,
	attendanceSession,
	classTable,
	enrollment,
	notification,
} from "@/server/db/schema";

export const attendanceRouter = createTRPCRouter({
	// ── Teacher: create attendance session ──
	createSession: protectedProcedure
		.input(
			z.object({
				classId: z.string(),
				date: z.string(),
				qrCode: z.string().optional(),
				sessionType: z.enum(["lecture", "lab", "tutorial"]),
				topic: z.string().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			//ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });

			// No duplicate session for same class + date + type
			const existing = await ctx.db.query.attendanceSession.findFirst({
				where: and(
					eq(attendanceSession.classId, input.classId),
					eq(attendanceSession.date, input.date),
					eq(attendanceSession.sessionType, input.sessionType),
				),
			});
			if (existing)
				throw new TRPCError({
					code: "CONFLICT",
					message: "Session already exists for this class, date, and type",
				});

			const sessionId = nanoid();
			const qrCode = input.qrCode ?? nanoid(8).toUpperCase();

			await ctx.db.insert(attendanceSession).values({
				classId: input.classId,
				date: input.date,
				id: sessionId,
				qrCode,
				sessionType: input.sessionType,
				teacherId: ctx.session.user.id,
				topic: input.topic ?? null,
			});

			// Auto-create absent records for all enrolled students
			const enrollments = await ctx.db.query.enrollment.findMany({
				where: eq(enrollment.classId, input.classId),
			});
			if (enrollments.length > 0) {
				await ctx.db.insert(attendance).values(
					enrollments.map((enr) => ({
						classId: input.classId,
						id: nanoid(),
						method: "manual" as const,
						sessionId,
						status: "absent" as const,
						studentId: enr.studentId,
					})),
				);
			}

			return { qrCode, sessionId };
		}),

	// ── Teacher: get sessions for a class ──
	getSessions: protectedProcedure
		.input(z.object({ classId: z.string(), date: z.string().optional() }))
		.query(async ({ ctx, input }) => {
			const sessions = await ctx.db.query.attendanceSession.findMany({
				orderBy: [desc(attendanceSession.createdAt)],
				where: input.date
					? and(
							eq(attendanceSession.classId, input.classId),
							eq(attendanceSession.date, input.date),
						)
					: eq(attendanceSession.classId, input.classId),
				with: {
					attendances: { columns: { status: true, studentId: true } },
				},
			});
			return sessions;
		}),

	// ── Teacher: get attendance for a session ──
	getSessionAttendance: protectedProcedure
		.input(z.object({ sessionId: z.string() }))
		.query(async ({ ctx, input }) => {
			return ctx.db.query.attendance.findMany({
				orderBy: [desc(attendance.markedAt)],
				where: eq(attendance.sessionId, input.sessionId),
				with: {
					student: {
						columns: { email: true, enrollmentId: true, id: true, name: true },
					},
				},
			});
		}),

	// ── Teacher: mark single student ──
	markStudent: protectedProcedure
		.input(
			z.object({
				method: z.enum(["manual", "qr", "biometric"]).optional(),
				sessionId: z.string(),
				status: z.enum(["present", "absent", "late"]),
				studentId: z.string(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });

			const existing = await ctx.db.query.attendance.findFirst({
				where: and(
					eq(attendance.sessionId, input.sessionId),
					eq(attendance.studentId, input.studentId),
				),
			});

			const sess = await ctx.db.query.attendanceSession.findFirst({
				where: eq(attendanceSession.id, input.sessionId),
			});
			if (!sess) throw new TRPCError({ code: "NOT_FOUND" });

			if (existing) {
				await ctx.db
					.update(attendance)
					.set({
						method: input.method ?? existing.method,
						status: input.status,
						updatedAt: new Date(),
						updatedBy: ctx.session.user.id,
					})
					.where(eq(attendance.id, existing.id));
			} else {
				await ctx.db.insert(attendance).values({
					classId: sess.classId,
					id: nanoid(),
					method: input.method ?? "manual",
					sessionId: input.sessionId,
					status: input.status,
					studentId: input.studentId,
					updatedBy: ctx.session.user.id,
				});
			}

			// Notify student if marked absent
			if (input.status === "absent") {
				const cls = await ctx.db.query.classTable.findFirst({
					where: eq(classTable.id, sess.classId),
				});
				await ctx.db.insert(notification).values({
					entityId: input.sessionId,
					id: nanoid(),
					message: `You were marked absent for ${cls?.name ?? "class"} on ${sess.date}. Please contact your teacher if this is incorrect.`,
					title: "Absence Recorded",
					type: "absence",
					userId: input.studentId,
				});
			}
		}),

	// ── Teacher: bulk mark all students ──
	bulkMark: protectedProcedure
		.input(
			z.object({
				records: z.array(
					z.object({
						method: z.enum(["manual", "qr", "biometric"]).optional(),
						status: z.enum(["present", "absent", "late"]),
						studentId: z.string(),
					}),
				),
				sessionId: z.string(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			//ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });

			const sess = await ctx.db.query.attendanceSession.findFirst({
				where: eq(attendanceSession.id, input.sessionId),
			});
			if (!sess) throw new TRPCError({ code: "NOT_FOUND" });

			for (const rec of input.records) {
				const existing = await ctx.db.query.attendance.findFirst({
					where: and(
						eq(attendance.sessionId, input.sessionId),
						eq(attendance.studentId, rec.studentId),
					),
				});
				if (existing) {
					await ctx.db
						.update(attendance)
						.set({
							method: rec.method ?? "manual",
							status: rec.status,
							updatedAt: new Date(),
							updatedBy: ctx.session.user.id,
						})
						.where(eq(attendance.id, existing.id));
				} else {
					await ctx.db.insert(attendance).values({
						classId: sess.classId,
						id: nanoid(),
						method: rec.method ?? "manual",
						sessionId: input.sessionId,
						status: rec.status,
						studentId: rec.studentId,
						updatedBy: ctx.session.user.id,
					});
				}
			}

			// Check low attendance and notify
			const cls = await ctx.db.query.classTable.findFirst({
				where: eq(classTable.id, sess.classId),
			});
			if (cls) {
				for (const rec of input.records.filter((r) => r.status === "absent")) {
					await ctx.db.insert(notification).values({
						entityId: input.sessionId,
						id: nanoid(),
						message: `You were marked absent for ${cls.name} on ${sess.date}.`,
						title: "Absence Recorded",
						type: "absence",
						userId: rec.studentId,
					});
				}
			}
		}),

	// ── Student: get own attendance for a class ──
	getMyAttendance: protectedProcedure
		.input(
			z.object({
				classId: z.string(),
				dateFrom: z.string().optional(),
				dateTo: z.string().optional(),
			}),
		)
		.query(async ({ ctx, input }) => {
			const records = await ctx.db.query.attendance.findMany({
				orderBy: [desc(attendance.markedAt)],
				where: and(
					eq(attendance.studentId, ctx.session.user.id),
					eq(attendance.classId, input.classId),
				),
				with: {
					class: { columns: { id: true, name: true, subject: true } }, 
					session: {
						columns: { date: true, sessionType: true, topic: true, id: true },
					},
				},
			});
			let result = records;
			if (input.dateFrom)
				result = result.filter((r) => r.session.date >= input.dateFrom!);
			if (input.dateTo)
				result = result.filter((r) => r.session.date <= input.dateTo!);
			return result;
		}),

	// ── Student: get all attendance across all classes ──
	getMyAllAttendance: protectedProcedure.query(async ({ ctx }) => {
		return ctx.db.query.attendance.findMany({
			orderBy: [desc(attendance.markedAt)],
			where: eq(attendance.studentId, ctx.session.user.id),
			with: {
				class: { columns: { id: true, name: true, subject: true } },
				session: {
					columns: { date: true, id: true, sessionType: true, topic: true },
				},
			},
		});
	}),

	// ── Teacher: close session ──
	closeSession: protectedProcedure
		.input(z.object({ sessionId: z.string() }))
		.mutation(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });
			await ctx.db
				.update(attendanceSession)
				.set({ status: "closed", updatedAt: new Date() })
				.where(eq(attendanceSession.id, input.sessionId));
		}),
});
