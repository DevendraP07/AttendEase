import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { discrepancy, notification } from "@/server/db/schema";

export const discrepancyRouter = createTRPCRouter({
	// Student: report discrepancy
	create: protectedProcedure
		.input(
			z.object({
				classId: z.string(),
				reason: z.string().min(1),
				sessionId: z.string(),
				teacherId: z.string(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			//ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "student")
				throw new TRPCError({ code: "FORBIDDEN" });

			const existing = await ctx.db.query.discrepancy.findFirst({
				where: and(
					eq(discrepancy.studentId, ctx.session.user.id),
					eq(discrepancy.sessionId, input.sessionId),
				),
			});
			if (existing)
				throw new TRPCError({
					code: "CONFLICT",
					message: "Discrepancy already reported for this session",
				});

			const discId = nanoid();
			await ctx.db.insert(discrepancy).values({
				classId: input.classId,
				id: discId,
				reason: input.reason,
				sessionId: input.sessionId,
				studentId: ctx.session.user.id,
				teacherId: input.teacherId,
			});

			await ctx.db.insert(notification).values({
				entityId: discId,
				id: nanoid(),
				message:
					"A student has reported an attendance discrepancy. Please review.",
				title: "Attendance Discrepancy Reported",
				type: "query",
				userId: input.teacherId,
			});

			return { discId };
		}),

	getMine: protectedProcedure.query(async ({ ctx }) => {
		return ctx.db.query.discrepancy.findMany({
			orderBy: [desc(discrepancy.createdAt)],
			where: eq(discrepancy.studentId, ctx.session.user.id),
			with: {
				class: { columns: { id: true, name: true } },
				session: { columns: { date: true, id: true, sessionType: true } },
				teacher: { columns: { id: true, name: true } },
			},
		});
	}),

	getForTeacher: protectedProcedure.query(async ({ ctx }) => {
		//ts-expect-error — additionalFields
		if ((ctx.session.user.role as string) !== "teacher")
			throw new TRPCError({ code: "FORBIDDEN" });
		return ctx.db.query.discrepancy.findMany({
			orderBy: [desc(discrepancy.createdAt)],
			where: eq(discrepancy.teacherId, ctx.session.user.id),
			with: {
				class: { columns: { id: true, name: true } },
				session: { columns: { date: true, id: true, sessionType: true } },
				student: {
					columns: { email: true, enrollmentId: true, id: true, name: true },
				},
			},
		});
	}),

	resolve: protectedProcedure
		.input(
			z.object({ discrepancyId: z.string(), resolution: z.string().min(1) }),
		)
		.mutation(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });
			const disc = await ctx.db.query.discrepancy.findFirst({
				where: eq(discrepancy.id, input.discrepancyId),
			});
			if (!disc) throw new TRPCError({ code: "NOT_FOUND" });

			await ctx.db
				.update(discrepancy)
				.set({
					resolution: input.resolution,
					status: "resolved",
					updatedAt: new Date(),
				})
				.where(eq(discrepancy.id, input.discrepancyId));

			await ctx.db.insert(notification).values({
				entityId: input.discrepancyId,
				id: nanoid(),
				message: `Your attendance discrepancy has been resolved: ${input.resolution}`,
				title: "Discrepancy Resolved",
				type: "system",
				userId: disc.studentId,
			});
		}),
});
