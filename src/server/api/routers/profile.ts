import { eq } from "drizzle-orm";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { user } from "@/server/db/schema";

export const profileRouter = createTRPCRouter({
	getMe: protectedProcedure.query(async ({ ctx }) => {
		return ctx.db.query.user.findFirst({
			columns: {
				createdAt: true,
				department: true,
				email: true,
				employeeId: true,
				enrollmentId: true,
				id: true,
				isActive: true,
				name: true,
				phone: true,
				role: true,
			},
			where: eq(user.id, ctx.session.user.id),
		});
	}),

	update: protectedProcedure
		.input(
			z.object({
				department: z.string().optional(),
				name: z.string().min(1).optional(),
				phone: z.string().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await ctx.db
				.update(user)
				.set({
					department: input.department ?? undefined,
					name: input.name ?? undefined,
					phone: input.phone ?? undefined,
					updatedAt: new Date(),
				})
				.where(eq(user.id, ctx.session.user.id));
		}),
});
