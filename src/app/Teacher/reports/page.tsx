"use client";

import { DownloadIcon } from "lucide-react";
import { useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

function tooltipFormatter(value: unknown) {
	return [`${String(value)}%`, "Attendance"];
}

export default function TeacherReportsPage() {
	const [selectedClass, setSelectedClass] = useState("");
	const [dateFrom, setDateFrom] = useState("");
	const [dateTo, setDateTo] = useState("");
	const [reportDate, setReportDate] = useState(
		new Date().toISOString().split("T")[0] ?? "",
	);

	const { data: classes } = api.class.getMine.useQuery();

	const { data: summary, isLoading: sLoading } =
		api.report.getClassSummary.useQuery(
			{
				classId: selectedClass,
				dateFrom: dateFrom || undefined,
				dateTo: dateTo || undefined,
			},
			{ enabled: !!selectedClass },
		);

	const { data: daily, isLoading: dLoading } =
		api.report.getDailyReport.useQuery(
			{ classId: selectedClass, date: reportDate },
			{ enabled: !!selectedClass && !!reportDate },
		);

	const chartData =
		summary?.map((s) => ({
			name: s.name.split(" ")[0] ?? s.name,
			percentage: s.percentage,
		})) ?? [];

	const cls = classes?.find((c) => c.id === selectedClass);

	function exportCSV() {
		if (!summary) return;
		const rows = [
			["Name", "Total", "Present", "Absent", "Late", "Percentage"],
			...summary.map((s) => [
				s.name,
				s.total,
				s.present,
				s.absent,
				s.late,
				`${s.percentage}%`,
			]),
		];
		const csv = rows.map((r) => r.join(",")).join("\n");
		const blob = new Blob([csv], { type: "text/csv" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `attendance-${cls?.name ?? "report"}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h1 className="font-black text-3xl text-slate-900">
						Reports & Analytics
					</h1>
					<p className="mt-1 text-slate-500 text-sm">
						Generate attendance reports and track trends
					</p>
				</div>
				{summary && (
					<Button
						className="border-slate-200 text-slate-600 hover:bg-slate-50"
						onClick={exportCSV}
						size="sm"
						variant="outline"
					>
						<DownloadIcon className="mr-2 h-4 w-4" /> Export CSV
					</Button>
				)}
			</div>

			{/* FILTERS */}
			<div className="rounded-2xl border border-slate-200 bg-white p-5">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
					<div className="space-y-1.5">
						<Label className="text-slate-500 text-xs">Class *</Label>
						<Select onValueChange={setSelectedClass} value={selectedClass}>
							<SelectTrigger className="border-slate-200">
								<SelectValue placeholder="Select class" />
							</SelectTrigger>
							<SelectContent>
								{classes?.map((c) => (
									<SelectItem key={c.id} value={c.id}>
										{c.name} — {c.subject}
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
					<div className="space-y-1.5">
						<Label className="text-slate-500 text-xs">Daily Report Date</Label>
						<Input
							className="border-slate-200"
							onChange={(e) => setReportDate(e.target.value)}
							type="date"
							value={reportDate}
						/>
					</div>
				</div>
			</div>

			{!selectedClass ? (
				<div className="rounded-2xl border border-slate-200 border-dashed py-16 text-center">
					<p className="text-slate-400 text-sm">
						Select a class to view reports
					</p>
				</div>
			) : (
				<Tabs defaultValue="summary">
					<TabsList className="border border-slate-200 bg-slate-50">
						<TabsTrigger
							className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
							value="summary"
						>
							Summary
						</TabsTrigger>
						<TabsTrigger
							className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
							value="chart"
						>
							Chart
						</TabsTrigger>
						<TabsTrigger
							className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
							value="daily"
						>
							Daily
						</TabsTrigger>
					</TabsList>

					{/* SUMMARY */}
					<TabsContent className="mt-5" value="summary">
						{sLoading ? (
							<div className="space-y-3">
								<Skeleton className="h-14 rounded-xl" />
								<Skeleton className="h-14 rounded-xl" />
								<Skeleton className="h-14 rounded-xl" />
							</div>
						) : !summary?.length ? (
							<p className="py-10 text-center text-slate-400 text-sm">
								No attendance data found
							</p>
						) : (
							<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
								<div className="grid grid-cols-5 border-slate-100 border-b bg-slate-50 px-5 py-2.5 font-semibold text-slate-500 text-xs uppercase tracking-wide">
									<span className="col-span-2">Student</span>
									<span className="text-center">Present</span>
									<span className="text-center">Absent</span>
									<span className="text-center">Attendance</span>
								</div>
								<div className="divide-y divide-slate-100">
									{summary.map((s) => (
										<div
											className="grid grid-cols-5 items-center px-5 py-3.5"
											key={s.studentId}
										>
											<span className="col-span-2 font-semibold text-slate-900 text-sm">
												{s.name}
											</span>
											<span className="text-center text-emerald-600 text-sm">
												{s.present}
											</span>
											<span className="text-center text-red-500 text-sm">
												{s.absent}
											</span>
											<div className="flex items-center justify-center gap-2">
												<div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
													<div
														className={`h-full rounded-full ${s.percentage >= 75 ? "bg-emerald-500" : "bg-red-500"}`}
														style={{ width: `${s.percentage}%` }}
													/>
												</div>
												<Badge
													className={`border text-[10px] ${s.percentage >= 75 ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-600"}`}
												>
													{s.percentage}%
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
						{sLoading ? (
							<Skeleton className="h-72 w-full rounded-xl" />
						) : (
							<div className="rounded-2xl border border-slate-200 bg-white p-6">
								<h3 className="mb-5 font-bold text-slate-900 text-sm">
									Attendance % per Student
								</h3>
								<ResponsiveContainer height={300} width="100%">
									<BarChart
										data={chartData}
										margin={{ bottom: 5, left: -10, right: 10, top: 5 }}
									>
										<CartesianGrid
											stroke="rgba(0,0,0,0.05)"
											strokeDasharray="3 3"
										/>
										<XAxis
											dataKey="name"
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
											formatter={tooltipFormatter}
										/>
										<Bar
											dataKey="percentage"
											name="Attendance"
											radius={[4, 4, 0, 0]}
										>
											{chartData.map((entry) => (
												<Cell
													fill={entry.percentage >= 75 ? "#10b981" : "#ef4444"}
													key={entry.name}
												/>
											))}
										</Bar>
									</BarChart>
								</ResponsiveContainer>
							</div>
						)}
					</TabsContent>

					{/* DAILY */}
					<TabsContent className="mt-5" value="daily">
						{dLoading ? (
							<Skeleton className="h-48 rounded-xl" />
						) : !daily?.length ? (
							<p className="py-10 text-center text-slate-400 text-sm">
								No sessions on {reportDate}
							</p>
						) : (
							<div className="space-y-4">
								{daily.map((sess) => (
									<div
										className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
										key={sess.id}
									>
										<div className="flex items-center justify-between border-slate-100 border-b bg-slate-50 px-5 py-3">
											<p className="font-bold text-slate-900 text-sm capitalize">
												{sess.sessionType} Session
											</p>
											{sess.topic && (
												<p className="text-slate-500 text-xs">{sess.topic}</p>
											)}
										</div>
										<div className="divide-y divide-slate-100">
											{sess.attendances.map((att) => (
												<div
													className="flex items-center justify-between px-5 py-3"
													key={att.id}
												>
													<p className="text-slate-900 text-sm">
														{att.student.name}
													</p>
													<Badge
														className={`border text-[10px] capitalize ${att.status === "present" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : att.status === "late" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-red-200 bg-red-50 text-red-600"}`}
													>
														{att.status}
													</Badge>
												</div>
											))}
										</div>
									</div>
								))}
							</div>
						)}
					</TabsContent>
				</Tabs>
			)}
		</div>
	);
}
