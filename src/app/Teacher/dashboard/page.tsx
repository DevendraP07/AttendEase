"use client";

import {
	BookOpenIcon,
	ClipboardListIcon,
	MessageSquareIcon,
	UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";

export default function TeacherDashboard() {
	const { data: classes, isLoading: cLoading } = api.class.getMine.useQuery();
	const { data: queries } = api.query.getForTeacher.useQuery();
	const { data: discrepancies } = api.discrepancy.getForTeacher.useQuery();

	const totalStudents =
		classes?.reduce((s, c) => s + c.enrollments.length, 0) ?? 0;
	const pendingQueries =
		queries?.filter((q) => q.status === "pending").length ?? 0;
	const pendingDisc =
		discrepancies?.filter((d) => d.status === "pending").length ?? 0;

	const stats = [
		{
			color: "text-blue-600",
			href: "/Teacher/classes",
			icon: BookOpenIcon,
			label: "My Classes",
			loading: cLoading,
			value: classes?.length ?? 0,
		},
		{
			color: "text-emerald-600",
			href: "/Teacher/classes",
			icon: UsersIcon,
			label: "Total Students",
			loading: cLoading,
			value: totalStudents,
		},
		{
			color: "text-amber-600",
			href: "/Teacher/queries",
			icon: MessageSquareIcon,
			label: "Pending Queries",
			loading: false,
			value: pendingQueries,
		},
		{
			color: "text-red-600",
			href: "/Teacher/queries",
			icon: ClipboardListIcon,
			label: "Discrepancies",
			loading: false,
			value: pendingDisc,
		},
	];

	return (
		<div className="space-y-8">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h1 className="font-black text-3xl text-slate-900">Dashboard</h1>
					<p className="mt-1 text-slate-500 text-sm">
						Overview of your classes and attendance
					</p>
				</div>
				<Button
					asChild
					className="border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700"
				>
					<Link href="/Teacher/attendance">Mark Attendance</Link>
				</Button>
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
									<p className="font-black text-3xl text-slate-900">
										{s.value}
									</p>
								)}
								<p className="mt-1 text-slate-500 text-xs">{s.label}</p>
							</CardContent>
						</Card>
					</Link>
				))}
			</div>

			{/* QUICK ACTIONS */}
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				{[
					{
						desc: "Create sessions and mark attendance",
						emoji: "📋",
						href: "/Teacher/attendance",
						label: "Mark Attendance",
					},
					{
						desc: "View attendance analytics and exports",
						emoji: "📊",
						href: "/Teacher/reports",
						label: "View Reports",
					},
					{
						desc: "Post updates to your class",
						emoji: "📢",
						href: "/Teacher/announcements",
						label: "Send Announcement",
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

			{/* CLASSES */}
			<div>
				<div className="mb-4 flex items-center justify-between">
					<h2 className="font-bold text-lg text-slate-900">My Classes</h2>
					<Link
						className="text-blue-600 text-xs transition hover:text-blue-700"
						href="/Teacher/classes"
					>
						View all →
					</Link>
				</div>
				{cLoading ? (
					<div className="space-y-3">
						<Skeleton className="h-20 rounded-xl" />
						<Skeleton className="h-20 rounded-xl" />
					</div>
				) : !classes?.length ? (
					<div className="rounded-2xl border border-slate-200 border-dashed py-12 text-center">
						<BookOpenIcon className="mx-auto mb-3 h-10 w-10 text-slate-300" />
						<p className="text-slate-500 text-sm">No classes yet</p>
						<Link href="/Teacher/classes">
							<Button
								className="mt-4 border-blue-200 text-blue-600 hover:bg-blue-50"
								size="sm"
								variant="outline"
							>
								Create Class
							</Button>
						</Link>
					</div>
				) : (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{classes.map((cls) => (
							<Link href={`/Teacher/classes/${cls.id}`} key={cls.id}>
								<div className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm">
									<div className="flex items-start justify-between">
										<div>
											<p className="font-bold text-slate-900">{cls.name}</p>
											<p className="mt-0.5 text-slate-500 text-xs">
												{cls.subject}
												{cls.section ? ` · Section ${cls.section}` : ""}
											</p>
										</div>
										<Badge className="border-blue-200 bg-blue-50 text-[10px] text-blue-700">
											{cls.enrollments.length} students
										</Badge>
									</div>
									<p className="mt-2 text-slate-400 text-xs">
										Threshold: {cls.lowAttendanceThreshold}%
									</p>
								</div>
							</Link>
						))}
					</div>
				)}
			</div>

			{/* PENDING QUERIES */}
			{pendingQueries > 0 && (
				<div>
					<div className="mb-4 flex items-center justify-between">
						<h2 className="font-bold text-lg text-slate-900">
							Pending Queries
						</h2>
						<Link
							className="text-blue-600 text-xs transition hover:text-blue-700"
							href="/Teacher/queries"
						>
							View all →
						</Link>
					</div>
					<div className="space-y-2">
						{queries
							?.filter((q) => q.status === "pending")
							.slice(0, 3)
							.map((q) => (
								<div
									className="flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50 p-4"
									key={q.id}
								>
									<div>
										<p className="font-semibold text-slate-900 text-sm">
											{q.subject}
										</p>
										<p className="text-slate-500 text-xs">
											{q.student.name} · {q.class.name}
										</p>
									</div>
									<Badge className="border-amber-200 bg-amber-100 text-[10px] text-amber-700">
										Pending
									</Badge>
								</div>
							))}
					</div>
				</div>
			)}
		</div>
	);
}
