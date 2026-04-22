import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { attendance, attendanceSession } from "@/server/db/schema";

export const reportRouter = createTRPCRouter({
	getClassSummary: protectedProcedure
		.input(
			z.object({
				classId: z.string(),
				dateFrom: z.string().optional(),
				dateTo: z.string().optional(),
			}),
		)
		.query(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });

			const records = await ctx.db.query.attendance.findMany({
				where: eq(attendance.classId, input.classId),
				with: {
					session: { columns: { date: true, id: true, sessionType: true } },
					student: { columns: { email: true, id: true, name: true } },
				},
			});

			let filtered = records;
			if (input.dateFrom)
				filtered = filtered.filter((r) => r.session.date >= input.dateFrom!);
			if (input.dateTo)
				filtered = filtered.filter((r) => r.session.date <= input.dateTo!);

			const studentMap: Record<
				string,
				{
					absent: number;
					late: number;
					name: string;
					present: number;
					studentId: string;
					total: number;
				}
			> = {};

			for (const rec of filtered) {
				const key = rec.studentId;
				if (!Object.hasOwn(studentMap, key)) {
					studentMap[key] = {
						absent: 0,
						late: 0,
						name: rec.student.name,
						present: 0,
						studentId: key,
						total: 0,
					};
				}
				studentMap[key]!.total++;
				if (rec.status === "present") studentMap[key]!.present++;
				else if (rec.status === "absent") studentMap[key]!.absent++;
				else if (rec.status === "late") studentMap[key]!.late++;
			}

			return Object.values(studentMap).map((s) => ({
				...s,
				percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
			}));
		}),

	getDailyReport: protectedProcedure
		.input(z.object({ classId: z.string(), date: z.string() }))
		.query(async ({ ctx, input }) => {
			// ts-expect-error — additionalFields
			if ((ctx.session.user.role as string) !== "teacher")
				throw new TRPCError({ code: "FORBIDDEN" });

			return ctx.db.query.attendanceSession.findMany({
				where: and(
					eq(attendanceSession.classId, input.classId),
					eq(attendanceSession.date, input.date),
				),
				with: {
					attendances: {
						with: {
							student: { columns: { email: true, id: true, name: true } },
						},
					},
				},
			});
		}),
});
