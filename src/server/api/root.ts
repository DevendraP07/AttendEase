import { announcementRouter } from "@/server/api/routers/announcement";
import { attendanceRouter } from "@/server/api/routers/attendance";
import { classRouter } from "@/server/api/routers/class";
import { discrepancyRouter } from "@/server/api/routers/discrepancy";
import { notificationRouter } from "@/server/api/routers/notification";
import { profileRouter } from "@/server/api/routers/profile";
import { queryRouter } from "@/server/api/routers/query";
import { reportRouter } from "@/server/api/routers/report";
import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";

export const appRouter = createTRPCRouter({
	announcement: announcementRouter,
	attendance: attendanceRouter,
	class: classRouter,
	discrepancy: discrepancyRouter,
	notification: notificationRouter,
	profile: profileRouter,
	query: queryRouter,
	report: reportRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
