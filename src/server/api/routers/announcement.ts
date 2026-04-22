import { TRPCError } from "@trpc/server";
import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { announcement, enrollment, notification } from "@/server/db/schema";

export const announcementRouter = createTRPCRouter({
	create: protectedProcedure
		.input(
			z.object({
				classId: z.string(),
				content: z.string().min(1),
				title: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });

			const annId = nanoid();
			await ctx.db.insert(announcement).values({
				classId: input.classId,
				content: input.content,
				id: annId,
				teacherId: ctx.session.user.id,
				title: input.title,
			});

			const enrollments = await ctx.db.query.enrollment.findMany({
				where: eq(enrollment.classId, input.classId),
			});
			if (enrollments.length > 0) {
				await ctx.db.insert(notification).values(
					enrollments.map((enr) => ({
						entityId: annId,
						id: nanoid(),
						message: input.content.slice(0, 120),
						title: `Announcement: ${input.title}`,
						type: "announcement" as const,
						userId: enr.studentId,
					})),
				);
			}
		}),

	getByClass: protectedProcedure
		.input(z.object({ classId: z.string() }))
		.query(async ({ ctx, input }) => {
			return ctx.db.query.announcement.findMany({
				orderBy: [desc(announcement.createdAt)],
				where: eq(announcement.classId, input.classId),
				with: { teacher: { columns: { id: true, name: true } } },
			});
		}),
});
