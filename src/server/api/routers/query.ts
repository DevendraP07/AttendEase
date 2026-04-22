import { TRPCError } from "@trpc/server";
import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { notification, query, queryReply } from "@/server/db/schema";

export const queryRouter = createTRPCRouter({
	// Student: create query
	create: protectedProcedure
		.input(
			z.object({
				attachment: z.string().optional(),
				classId: z.string(),
				description: z.string().min(1),
				subject: z.string().min(1),
				teacherId: z.string(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			//ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "student")
				throw new TRPCError({ code: "FORBIDDEN" });

			const queryId = nanoid();
			await ctx.db.insert(query).values({
				attachment: input.attachment ?? null,
				classId: input.classId,
				description: input.description,
				id: queryId,
				studentId: ctx.session.user.id,
				subject: input.subject,
				teacherId: input.teacherId,
			});

			await ctx.db.insert(notification).values({
				entityId: queryId,
				id: nanoid(),
				message: `A student has submitted a query: "${input.subject}"`,
				title: "New Student Query",
				type: "query",
				userId: input.teacherId,
			});

			return { queryId };
		}),

	// Student: get my queries
	getMine: protectedProcedure.query(async ({ ctx }) => {
		return ctx.db.query.query.findMany({
			orderBy: [desc(query.createdAt)],
			where: eq(query.studentId, ctx.session.user.id),
			with: {
				class: { columns: { id: true, name: true, subject: true } },
				replies: {
					orderBy: [desc(queryReply.createdAt)],
					with: { sender: { columns: { id: true, name: true, role: true } } },
				},
				teacher: { columns: { id: true, name: true } },
			},
		});
	}),

	// Teacher: get queries directed to me
	getForTeacher: protectedProcedure.query(async ({ ctx }) => {
		//ts-expect-error — additionalFields
		if ((ctx.session.user.role as string) !== "teacher")
			throw new TRPCError({ code: "FORBIDDEN" });
		return ctx.db.query.query.findMany({
			orderBy: [desc(query.createdAt)],
			where: eq(query.teacherId, ctx.session.user.id),
			with: {
				class: { columns: { id: true, name: true, subject: true } },
				replies: {
					orderBy: [desc(queryReply.createdAt)],
					with: { sender: { columns: { id: true, name: true, role: true } } },
				},
				student: {
					columns: { email: true, enrollmentId: true, id: true, name: true },
				},
			},
		});
	}),

	// Reply to query (both teacher and student)
	reply: protectedProcedure
		.input(z.object({ message: z.string().min(1), queryId: z.string() }))
		.mutation(async ({ ctx, input }) => {
			const q = await ctx.db.query.query.findFirst({
				where: eq(query.id, input.queryId),
			});
			if (!q) throw new TRPCError({ code: "NOT_FOUND" });

			await ctx.db.insert(queryReply).values({
				id: nanoid(),
				message: input.message,
				queryId: input.queryId,
				senderId: ctx.session.user.id,
			});

			const notifyUserId =
				ctx.session.user.id === q.teacherId ? q.studentId : q.teacherId;
			await ctx.db.insert(notification).values({
				entityId: input.queryId,
				id: nanoid(),
				message: `New reply on query: "${q.subject}"`,
				title: "Query Reply",
				type: "query",
				userId: notifyUserId,
			});
		}),

	// Teacher: resolve query
	resolve: protectedProcedure
		.input(z.object({ queryId: z.string() }))
		.mutation(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });
			const q = await ctx.db.query.query.findFirst({
				where: eq(query.id, input.queryId),
			});
			if (!q) throw new TRPCError({ code: "NOT_FOUND" });

			await ctx.db
				.update(query)
				.set({ status: "resolved", updatedAt: new Date() })
				.where(eq(query.id, input.queryId));

			await ctx.db.insert(notification).values({
				entityId: input.queryId,
				id: nanoid(),
				message: `Your query "${q.subject}" has been resolved.`,
				title: "Query Resolved",
				type: "query",
				userId: q.studentId,
			});
		}),
});
