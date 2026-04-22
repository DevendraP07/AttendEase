"use client";

import { useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/trpc/react";

function pctTooltip(value: unknown) {
	return [`${String(value)}%`, "Attendance"];
}

export default function StudentAttendancePage() {
	const [selectedClass, setSelectedClass] = useState("");
	const [dateFrom, setDateFrom] = useState("");
	const [dateTo, setDateTo] = useState("");

	const { data: enrollments } = api.class.getMyEnrolled.useQuery();
	const { data: allAttendance, isLoading } =
		api.attendance.getMyAllAttendance.useQuery();
	const { data: classAttendance } = api.attendance.getMyAttendance.useQuery(
		{
			classId: selectedClass,
			dateFrom: dateFrom || undefined,
			dateTo: dateTo || undefined,
		},
		{ enabled: !!selectedClass },
	);

	const displayRecords = selectedClass
		? (classAttendance ?? [])
		: (allAttendance ?? []);

	const present = displayRecords.filter((a) => a.status === "present").length;
	const absent = displayRecords.filter((a) => a.status === "absent").length;
	const late = displayRecords.filter((a) => a.status === "late").length;
	const total = displayRecords.length;
	const pct = total > 0 ? Math.round((present / total) * 100) : 0;

	// Monthly chart data
	const monthlyData = (() => {
		const months: Record<
			string,
			{
				absent: number;
				late: number;
				month: string;
				present: number;
				total: number;
			}
		> = {};
		for (const rec of displayRecords) {
			const date = new Date(rec.session.date);
			const key = date.toLocaleDateString("en-US", {
				month: "short",
				year: "2-digit",
			});
			if (!Object.hasOwn(months, key)) {
				months[key] = { absent: 0, late: 0, month: key, present: 0, total: 0 };
			}
			months[key]!.total++;
			if (rec.status === "present") months[key]!.present++;
			else if (rec.status === "absent") months[key]!.absent++;
			else if (rec.status === "late") months[key]!.late++;
		}
		return Object.values(months).map((m) => ({
			...m,
			percentage: m.total > 0 ? Math.round((m.present / m.total) * 100) : 0,
		}));
	})();

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-black text-3xl text-slate-900">Attendance</h1>
				<p className="mt-1 text-slate-500 text-sm">
					Track your attendance across all classes
				</p>
			</div>

			{/* FILTERS */}
			<div className="rounded-2xl border border-slate-200 bg-white p-5">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<div className="space-y-1.5">
						<Label className="text-slate-500 text-xs">Class</Label>
						<Select onValueChange={setSelectedClass} value={selectedClass}>
							<SelectTrigger className="border-slate-200">
								<SelectValue placeholder="All classes" />
							</SelectTrigger>
							<SelectContent>
								{enrollments?.map((enr) => (
									<SelectItem key={enr.class.id} value={enr.class.id}>
										{enr.class.name} — {enr.class.subject}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="space-y-1.5">
						<Label className="text-slate-500 text-xs">From</Label>
						<Input
							className="border-slate-200"
							onChange={(e) => setDateFrom(e.target.value)}
							type="date"
							value={dateFrom}
						/>
					</div>
					<div className="space-y-1.5">
						<Label className="text-slate-500 text-xs">To</Label>
						<Input
							className="border-slate-200"
							onChange={(e) => setDateTo(e.target.value)}
							type="date"
							value={dateTo}
						/>
					</div>
				</div>
			</div>

			{/* SUMMARY CARDS */}
			<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				{[
					{
						bg: "bg-blue-50 text-blue-700",
						label: "Total Sessions",
						value: total,
					},
					{
						bg: "bg-emerald-50 text-emerald-700",
						label: "Present",
						value: present,
					},
					{ bg: "bg-red-50 text-red-600", label: "Absent", value: absent },
					{ bg: "bg-amber-50 text-amber-700", label: "Late", value: late },
				].map((s) => (
					<div className={`rounded-2xl p-5 ${s.bg}`} key={s.label}>
						<p className="font-black text-3xl">{s.value}</p>
						<p className="mt-1 font-semibold text-xs opacity-70">{s.label}</p>
					</div>
				))}
			</div>

			{/* PROGRESS BAR */}
			{total > 0 && (
				<div className="rounded-2xl border border-slate-200 bg-white p-5">
					<div className="mb-2 flex items-center justify-between">
						<p className="font-bold text-slate-900 text-sm">
							Overall Attendance
						</p>
						<Badge
							className={`border font-black text-sm ${pct >= 75 ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-600"}`}
						>
							{pct}%
						</Badge>
					</div>
					<div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
						<div
							className={`h-full rounded-full transition-all ${pct >= 75 ? "bg-emerald-500" : "bg-red-500"}`}
							style={{ width: `${pct}%` }}
						/>
					</div>
					{pct < 75 && (
						<p className="mt-2 text-red-500 text-xs">
							⚠️ Below 75% threshold — attendance action required
						</p>
					)}
				</div>
			)}

			<Tabs defaultValue="records">
				<TabsList className="border border-slate-200 bg-slate-50">
					<TabsTrigger
						className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
						value="records"
					>
						Records
					</TabsTrigger>
					<TabsTrigger
						className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
						value="chart"
					>
						Monthly Chart
					</TabsTrigger>
				</TabsList>

				{/* RECORDS */}
				<TabsContent className="mt-5" value="records">
					{isLoading ? (
						<div className="space-y-3">
							<Skeleton className="h-14 rounded-xl" />
							<Skeleton className="h-14 rounded-xl" />
							<Skeleton className="h-14 rounded-xl" />
							<Skeleton className="h-14 rounded-xl" />
						</div>
					) : !displayRecords.length ? (
						<div className="rounded-2xl border border-slate-200 border-dashed py-16 text-center">
							<p className="text-slate-400 text-sm">
								No attendance records found
							</p>
						</div>
					) : (
						<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
							<div className="grid grid-cols-4 border-slate-100 border-b bg-slate-50 px-5 py-2.5 font-semibold text-slate-500 text-xs uppercase tracking-wide">
								<span className="col-span-2">Session</span>
								<span>Method</span>
								<span className="text-right">Status</span>
							</div>
							<div className="max-h-[500px] divide-y divide-slate-100 overflow-y-auto">
								{displayRecords.map((att) => (
									<div
										className="grid grid-cols-4 items-center px-5 py-3.5"
										key={att.id}
									>
										<div className="col-span-2">
											<p className="font-semibold text-slate-900 text-sm">
												{att.class.name} —{" "}
												<span className="capitalize">
													{att.session.sessionType}
												</span>
											</p>
											<p className="text-slate-400 text-xs">
												{att.session.date}
											</p>
											{att.session.topic && (
												<p className="text-slate-300 text-xs">
													{att.session.topic}
												</p>
											)}
										</div>
										<span className="text-slate-500 text-xs capitalize">
											{att.method}
										</span>
										<div className="flex justify-end">
											<Badge
												className={`border text-[10px] capitalize ${att.status === "present" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : att.status === "late" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-red-200 bg-red-50 text-red-600"}`}
											>
												{att.status}
											</Badge>
										</div>
									</div>
								))}
							</div>
						</div>
					)}
				</TabsContent>

				{/* CHART */}
				<TabsContent className="mt-5" value="chart">
					{monthlyData.length === 0 ? (
						<p className="py-10 text-center text-slate-400 text-sm">
							No data to chart yet
						</p>
					) : (
						<div className="rounded-2xl border border-slate-200 bg-white p-6">
							<h3 className="mb-5 font-bold text-slate-900 text-sm">
								Monthly Attendance %
							</h3>
							<ResponsiveContainer height={280} width="100%">
								<BarChart
									data={monthlyData}
									margin={{ bottom: 5, left: -10, right: 10, top: 5 }}
								>
									<CartesianGrid
										stroke="rgba(0,0,0,0.04)"
										strokeDasharray="3 3"
									/>
									<XAxis
										dataKey="month"
										tick={{ fill: "#64748b", fontSize: 12 }}
									/>
									<YAxis
										domain={[0, 100]}
										tick={{ fill: "#64748b", fontSize: 12 }}
										unit="%"
									/>
									<Tooltip
										contentStyle={{
											border: "1px solid #e2e8f0",
											borderRadius: 8,
											fontSize: 12,
										}}
										formatter={pctTooltip}
									/>
									<Bar
										dataKey="percentage"
										fill="#2563eb"
										name="Attendance"
										radius={[4, 4, 0, 0]}
									/>
								</BarChart>
							</ResponsiveContainer>
						</div>
					)}
				</TabsContent>
			</Tabs>
		</div>
	);
}
