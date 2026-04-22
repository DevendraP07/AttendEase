import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { classTable, enrollment, notification, user } from "@/server/db/schema";

export const classRouter = createTRPCRouter({
	// ── Teacher: get my classes ──
	getMine: protectedProcedure.query(async ({ ctx }) => {
		//ts-expect-error — additionalFields
		if ((ctx.session.user.role as string) !== "teacher")
			throw new TRPCError({ code: "FORBIDDEN" });
		return ctx.db.query.classTable.findMany({
			orderBy: [desc(classTable.createdAt)],
			where: and(
				eq(classTable.teacherId, ctx.session.user.id),
				eq(classTable.isActive, true),
			),
			with: {
				enrollments: { columns: { id: true, studentId: true } },
			},
		});
	}),

	getById: protectedProcedure
		.input(z.object({ id: z.string() }))
		.query(async ({ ctx, input }) => {
			const cls = await ctx.db.query.classTable.findFirst({
				where: eq(classTable.id, input.id),
				with: {
					enrollments: {
						with: {
							student: {
								columns: {
									id: true,
									name: true,
									email: true,
									enrollmentId: true,
								},
							},
						},
					},
					teacher: { columns: { id: true, name: true, email: true } },
				},
			});
			if (!cls) throw new TRPCError({ code: "NOT_FOUND" });
			return cls;
		}),

	// ── Student: get enrolled classes ──
	getMyEnrolled: protectedProcedure.query(async ({ ctx }) => {
		//ts-expect-error — additionalFields
		if ((ctx.session.user.role as string) !== "student")
			throw new TRPCError({ code: "FORBIDDEN" });
		return ctx.db.query.enrollment.findMany({
			orderBy: [desc(enrollment.enrolledAt)],
			where: eq(enrollment.studentId, ctx.session.user.id),
			with: {
				class: {
					with: { teacher: { columns: { id: true, name: true } } },
				},
			},
		});
	}),

	// ── Teacher: create class ──
	create: protectedProcedure
		.input(
			z.object({
				department: z.string().optional(),
				lowAttendanceThreshold: z.number().int().min(1).max(100).optional(),
				name: z.string().min(1),
				schedule: z.string().optional(),
				section: z.string().optional(),
				subject: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });
			const classId = nanoid();
			await ctx.db.insert(classTable).values({
				department: input.department ?? null,
				id: classId,
				lowAttendanceThreshold: input.lowAttendanceThreshold ?? 75,
				name: input.name,
				schedule: input.schedule ?? null,
				section: input.section ?? null,
				subject: input.subject,
				teacherId: ctx.session.user.id,
			});
			return { classId };
		}),

	// ── Teacher: enroll student ──
	enrollStudent: protectedProcedure
		.input(z.object({ classId: z.string(), studentEmail: z.string().email() }))
		.mutation(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });

			const student = await ctx.db.query.user.findFirst({
				where: and(
					eq(user.email, input.studentEmail),
					eq(user.role, "student"),
				),
			});
			if (!student)
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Student not found",
				});

			const existing = await ctx.db.query.enrollment.findFirst({
				where: and(
					eq(enrollment.classId, input.classId),
					eq(enrollment.studentId, student.id),
				),
			});
			if (existing)
				throw new TRPCError({
					code: "CONFLICT",
					message: "Student already enrolled",
				});

			await ctx.db.insert(enrollment).values({
				classId: input.classId,
				id: nanoid(),
				studentId: student.id,
			});

			await ctx.db.insert(notification).values({
				entityId: input.classId,
				id: nanoid(),
				message: `You have been enrolled in a new class. Check your dashboard for details.`,
				title: "Enrolled in Class",
				type: "system",
				userId: student.id,
			});
		}),

	// ── Teacher: remove student ──
	removeStudent: protectedProcedure
		.input(z.object({ classId: z.string(), studentId: z.string() }))
		.mutation(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });
			const existing = await ctx.db.query.enrollment.findFirst({
				where: and(
					eq(enrollment.classId, input.classId),
					eq(enrollment.studentId, input.studentId),
				),
			});
			if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
			await ctx.db.delete(enrollment).where(eq(enrollment.id, existing.id));
		}),
});
