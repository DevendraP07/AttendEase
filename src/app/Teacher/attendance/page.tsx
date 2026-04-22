"use client";

import {
	CheckCircleIcon,
	ClockIcon,
	QrCodeIcon,
	XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import { api } from "@/trpc/react";

type AttendanceStatus = "absent" | "late" | "present";
type AttendanceMethod = "biometric" | "manual" | "qr";

const STATUS_STYLES: Record<AttendanceStatus, string> = {
	absent: "border-red-200 bg-red-50 text-red-700",
	late: "border-amber-200 bg-amber-50 text-amber-700",
	present: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const STATUS_ICONS: Record<AttendanceStatus, React.ElementType> = {
	absent: XCircleIcon,
	late: ClockIcon,
	present: CheckCircleIcon,
};

export default function TeacherAttendancePage() {
	const [selectedClass, setSelectedClass] = useState("");
	const [selectedDate, setSelectedDate] = useState(
		new Date().toISOString().split("T")[0] ?? "",
	);
	const [sessionType, setSessionType] = useState<
		"lab" | "lecture" | "tutorial"
	>("lecture");
	const [topic, setTopic] = useState("");
	const [activeSession, setActiveSession] = useState("");
	const [localStatus, setLocalStatus] = useState<
		Record<string, AttendanceStatus>
	>({});
	const [localMethod, setLocalMethod] = useState<
		Record<string, AttendanceMethod>
	>({});

	const { data: classes } = api.class.getMine.useQuery();
	const { data: cls } = api.class.getById.useQuery(
		{ id: selectedClass },
		{ enabled: !!selectedClass },
	);
	const { data: sessionAttendance, refetch: refetchAttendance } =
		api.attendance.getSessionAttendance.useQuery(
			{ sessionId: activeSession },
			{ enabled: !!activeSession },
		);

	const createSession = api.attendance.createSession.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: (data) => {
			setActiveSession(data.sessionId);
			toast.success(`Session created! QR Code: ${data.qrCode}`);
		},
	});

	const bulkMark = api.attendance.bulkMark.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			void refetchAttendance();
			toast.success("Attendance saved!");
		},
	});

	const closeSession = api.attendance.closeSession.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			setActiveSession("");
			setLocalStatus({});
			toast.success("Session closed.");
		},
	});

	function handleStatusChange(studentId: string, status: AttendanceStatus) {
		setLocalStatus((p) => ({ ...p, [studentId]: status }));
	}

	function handleSaveAll() {
		if (!cls || !activeSession) return;
		const records = cls.enrollments.map((enr) => ({
			method: (localMethod[enr.student.id] ?? "manual") as AttendanceMethod,
			status: localStatus[enr.student.id] ?? "absent",
			studentId: enr.student.id,
		}));
		bulkMark.mutate({ records, sessionId: activeSession });
	}

	function markAllPresent() {
		if (!cls) return;
		const bulk: Record<string, AttendanceStatus> = {};
		for (const enr of cls.enrollments) {
			bulk[enr.student.id] = "present";
		}
		setLocalStatus(bulk);
	}

	function getStudentStatus(studentId: string): AttendanceStatus {
		if (localStatus[studentId]) return localStatus[studentId]!;
		const rec = sessionAttendance?.find((a) => a.studentId === studentId);
		return rec ? (rec.status as AttendanceStatus) : "absent";
	}

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-black text-3xl text-slate-900">Attendance</h1>
				<p className="mt-1 text-slate-500 text-sm">
					Create sessions and mark student attendance
				</p>
			</div>

			{/* SESSION SETUP */}
			{!activeSession && (
				<div className="rounded-2xl border border-slate-200 bg-white p-6">
					<h2 className="mb-4 font-bold text-base text-slate-900">
						Create Attendance Session
					</h2>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
							<Label className="text-slate-500 text-xs">Date *</Label>
							<Input
								className="border-slate-200"
								onChange={(e) => setSelectedDate(e.target.value)}
								type="date"
								value={selectedDate}
							/>
						</div>
						<div className="space-y-1.5">
							<Label className="text-slate-500 text-xs">Session Type *</Label>
							<Select
								onValueChange={(v) => setSessionType(v as typeof sessionType)}
								value={sessionType}
							>
								<SelectTrigger className="border-slate-200">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="lecture">Lecture</SelectItem>
									<SelectItem value="lab">Lab</SelectItem>
									<SelectItem value="tutorial">Tutorial</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-1.5">
							<Label className="text-slate-500 text-xs">Topic (optional)</Label>
							<Input
								className="border-slate-200"
								onChange={(e) => setTopic(e.target.value)}
								placeholder="Today's topic"
								value={topic}
							/>
						</div>
					</div>
					<Button
						className="mt-4 border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700"
						disabled={
							!selectedClass || !selectedDate || createSession.isPending
						}
						onClick={() =>
							createSession.mutate({
								classId: selectedClass,
								date: selectedDate,
								sessionType,
								topic: topic || undefined,
							})
						}
					>
						{createSession.isPending
							? "Creating..."
							: "Create Session & Start Marking"}
					</Button>
				</div>
			)}

			{/* ACTIVE SESSION */}
			{activeSession && cls && (
				<div className="space-y-4">
					<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
						<div className="flex items-center gap-3">
							<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
								<QrCodeIcon className="h-5 w-5" />
							</div>
							<div>
								<p className="font-bold text-emerald-800 text-sm">
									Session Active — {cls.name}
								</p>
								<p className="text-emerald-600 text-xs">
									{selectedDate} · {sessionType}
								</p>
							</div>
						</div>
						<div className="flex gap-2">
							<Button
								className="h-8 border-slate-200 text-slate-600 text-xs hover:bg-slate-50"
								onClick={markAllPresent}
								size="sm"
								variant="outline"
							>
								Mark All Present
							</Button>
							<Button
								className="h-8 border-0 bg-blue-600 font-semibold text-white text-xs hover:bg-blue-700"
								disabled={bulkMark.isPending}
								onClick={handleSaveAll}
								size="sm"
							>
								{bulkMark.isPending ? "Saving..." : "Save All"}
							</Button>
							<Button
								className="h-8 border-red-200 text-red-500 text-xs hover:bg-red-50"
								disabled={closeSession.isPending}
								onClick={() =>
									closeSession.mutate({ sessionId: activeSession })
								}
								size="sm"
								variant="outline"
							>
								Close Session
							</Button>
						</div>
					</div>

					<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
						<div className="flex items-center justify-between border-slate-100 border-b px-5 py-3">
							<p className="font-bold text-slate-900 text-sm">
								{cls.enrollments.length} Students
							</p>
							<div className="flex gap-3 text-slate-500 text-xs">
								<span className="text-emerald-600">
									✓{" "}
									{
										Object.values(localStatus).filter((s) => s === "present")
											.length
									}{" "}
									Present
								</span>
								<span className="text-red-500">
									✗{" "}
									{
										Object.values(localStatus).filter((s) => s === "absent")
											.length
									}{" "}
									Absent
								</span>
								<span className="text-amber-600">
									⏱{" "}
									{
										Object.values(localStatus).filter((s) => s === "late")
											.length
									}{" "}
									Late
								</span>
							</div>
						</div>
						<div className="divide-y divide-slate-100">
							{cls.enrollments.map((enr) => {
								const status = getStudentStatus(enr.student.id);
								const Icon = STATUS_ICONS[status];
								return (
									<div
										className="flex items-center justify-between px-5 py-3.5"
										key={enr.student.id}
									>
										<div className="flex items-center gap-3">
											<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 font-bold text-blue-700 text-xs">
												{enr.student.name.charAt(0).toUpperCase()}
											</div>
											<div>
												<p className="font-semibold text-slate-900 text-sm">
													{enr.student.name}
												</p>
												{enr.student.enrollmentId && (
													<p className="text-slate-400 text-xs">
														{enr.student.enrollmentId}
													</p>
												)}
											</div>
										</div>
										<div className="flex items-center gap-2">
											<Icon
												className={`h-4 w-4 ${status === "present" ? "text-emerald-500" : status === "late" ? "text-amber-500" : "text-red-400"}`}
											/>
											<div className="flex gap-1">
												{(
													["present", "late", "absent"] as AttendanceStatus[]
												).map((s) => (
													<button
														className={`rounded-lg border px-2.5 py-1 font-medium text-xs capitalize transition ${status === s ? STATUS_STYLES[s] : "border-slate-200 text-slate-400 hover:border-slate-300"}`}
														key={s}
														onClick={() =>
															handleStatusChange(enr.student.id, s)
														}
														type="button"
													>
														{s}
													</button>
												))}
											</div>
											<Select
												onValueChange={(v) =>
													setLocalMethod((p) => ({
														...p,
														[enr.student.id]: v as AttendanceMethod,
													}))
												}
												value={localMethod[enr.student.id] ?? "manual"}
											>
												<SelectTrigger className="h-7 w-24 border-slate-200 text-xs">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="manual">Manual</SelectItem>
													<SelectItem value="qr">QR</SelectItem>
													<SelectItem value="biometric">Biometric</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</div>
								);
							})}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
