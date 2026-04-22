"use client";

import {
	BookOpenIcon,
	CalendarIcon,
	MessageSquareIcon,
	PercentIcon,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";

export default function StudentDashboard() {
	const { data: enrollments, isLoading: eLoading } =
		api.class.getMyEnrolled.useQuery();
	const { data: allAttendance } = api.attendance.getMyAllAttendance.useQuery();
	const { data: queries } = api.query.getMine.useQuery();
	const { data: notifications } = api.notification.getAll.useQuery();

	const totalClasses = enrollments?.length ?? 0;
	const unreadNotifs = notifications?.filter((n) => !n.isRead).length ?? 0;
	const pendingQueries =
		queries?.filter((q) => q.status === "pending").length ?? 0;

	const overallPct = (() => {
		if (!allAttendance?.length) return 0;
		const present = allAttendance.filter((a) => a.status === "present").length;
		return Math.round((present / allAttendance.length) * 100);
	})();

	const stats = [
		{
			color: "text-blue-600",
			href: "/Student/attendance",
			icon: BookOpenIcon,
			label: "Enrolled Classes",
			loading: eLoading,
			value: totalClasses,
		},
		{
			color: "text-emerald-600",
			href: "/Student/attendance",
			icon: PercentIcon,
			label: "Overall Attendance",
			loading: false,
			value: `${overallPct}%`,
		},
		{
			color: "text-amber-600",
			href: "/Student/queries",
			icon: MessageSquareIcon,
			label: "Pending Queries",
			loading: false,
			value: pendingQueries,
		},
		{
			color: "text-purple-600",
			href: "/Student/notifications",
			icon: CalendarIcon,
			label: "Notifications",
			loading: false,
			value: unreadNotifs,
		},
	];

	const recentAttendance = allAttendance?.slice(0, 5) ?? [];

	return (
		<div className="space-y-8">
			<div>
				<h1 className="font-black text-3xl text-slate-900">My Dashboard</h1>
				<p className="mt-1 text-slate-500 text-sm">
					Track your attendance and stay up to date
				</p>
			</div>

			{/* STATS */}
			<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				{stats.map((s) => (
					<Link href={s.href} key={s.label}>
						<Card className="cursor-pointer border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-md">
							<CardContent className="p-5">
								<s.icon className={`mb-3 h-5 w-5 ${s.color}`} />
								{s.loading ? (
									<Skeleton className="h-8 w-12" />
								) : (
									<p
										className={`font-black text-3xl ${overallPct < 75 && s.label === "Overall Attendance" ? "text-red-500" : "text-slate-900"}`}
									>
										{s.value}
									</p>
								)}
								<p className="mt-1 text-slate-500 text-xs">{s.label}</p>
							</CardContent>
						</Card>
					</Link>
				))}
			</div>

			{/* LOW ATTENDANCE WARNING */}
			{overallPct > 0 && overallPct < 75 && (
				<div className="rounded-2xl border border-red-200 bg-red-50 p-5">
					<div className="flex items-center gap-3">
						<span className="text-2xl">⚠️</span>
						<div>
							<p className="font-bold text-red-800">Low Attendance Alert</p>
							<p className="mt-0.5 text-red-600 text-sm">
								Your overall attendance is {overallPct}%, which is below the 75%
								threshold. Please attend more classes.
							</p>
						</div>
					</div>
				</div>
			)}

			{/* QUICK ACTIONS */}
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				{[
					{
						desc: "View daily, weekly & monthly records",
						emoji: "📅",
						href: "/Student/attendance",
						label: "View Attendance",
					},
					{
						desc: "Report issues or ask questions",
						emoji: "💬",
						href: "/Student/queries",
						label: "Submit Query",
					},
					{
						desc: "Check alerts and announcements",
						emoji: "🔔",
						href: "/Student/notifications",
						label: "Notifications",
					},
				].map((a) => (
					<Link href={a.href} key={a.label}>
						<div className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:border-blue-200 hover:shadow-sm">
							<div className="mb-3 text-3xl">{a.emoji}</div>
							<p className="font-bold text-slate-900 text-sm">{a.label}</p>
							<p className="mt-1 text-slate-500 text-xs">{a.desc}</p>
						</div>
					</Link>
				))}
			</div>

			{/* ENROLLED CLASSES */}
			<div>
				<h2 className="mb-4 font-bold text-lg text-slate-900">My Classes</h2>
				{eLoading ? (
					<div className="space-y-3">
						<Skeleton className="h-16 rounded-xl" />
						<Skeleton className="h-16 rounded-xl" />
					</div>
				) : !enrollments?.length ? (
					<p className="text-slate-400 text-sm">
						Not enrolled in any classes yet
					</p>
				) : (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{enrollments.map((enr) => {
							const classAttendance =
								allAttendance?.filter((a) => a.classId === enr.class.id) ?? [];
							const pct =
								classAttendance.length > 0
									? Math.round(
											(classAttendance.filter((a) => a.status === "present")
												.length /
												classAttendance.length) *
												100,
										)
									: null;
							return (
								<div
									className="rounded-xl border border-slate-200 bg-white p-5"
									key={enr.id}
								>
									<p className="font-bold text-slate-900">{enr.class.name}</p>
									<p className="mt-0.5 text-slate-500 text-xs">
										{enr.class.subject}
									</p>
									<p className="mt-0.5 text-slate-400 text-xs">
										by {enr.class.teacher.name}
									</p>
									{pct !== null && (
										<div className="mt-3 flex items-center gap-2">
											<div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
												<div
													className={`h-full rounded-full ${pct >= 75 ? "bg-emerald-500" : "bg-red-500"}`}
													style={{ width: `${pct}%` }}
												/>
											</div>
											<Badge
												className={`border text-[10px] ${pct >= 75 ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-600"}`}
											>
												{pct}%
											</Badge>
										</div>
									)}
								</div>
							);
						})}
					</div>
				)}
			</div>

			{/* RECENT ATTENDANCE */}
			{recentAttendance.length > 0 && (
				<div>
					<div className="mb-4 flex items-center justify-between">
						<h2 className="font-bold text-lg text-slate-900">
							Recent Attendance
						</h2>
						<Link
							className="text-blue-600 text-xs hover:text-blue-700"
							href="/Student/attendance"
						>
							View all →
						</Link>
					</div>
					<div className="space-y-2">
						{recentAttendance.map((att) => (
							<div
								className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-4 py-3"
								key={att.id}
							>
								<div>
									<p className="font-semibold text-slate-900 text-sm">
										{att.class.name}
									</p>
									<p className="text-slate-400 text-xs">
										{att.session.date} ·{" "}
										<span className="capitalize">
											{att.session.sessionType}
										</span>
									</p>
								</div>
								<Badge
									className={`border text-[10px] capitalize ${att.status === "present" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : att.status === "late" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-red-200 bg-red-50 text-red-600"}`}
								>
									{att.status}
								</Badge>
							</div>
						))}
					</div>
				</div>
			)}
		</div>
	);
}
