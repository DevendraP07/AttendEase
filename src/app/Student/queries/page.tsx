"use client";

import { MessageSquareIcon, PlusIcon, SendIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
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
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc/react";

const STATUS_STYLES: Record<string, string> = {
	pending: "border-amber-200 bg-amber-50 text-amber-700",
	resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export default function StudentQueriesPage() {
	const [open, setOpen] = useState(false);
	const [discOpen, setDiscOpen] = useState(false);
	const [qForm, setQForm] = useState({
		classId: "",
		description: "",
		subject: "",
		teacherId: "",
	});
	const [dForm, setDForm] = useState({
		classId: "",
		reason: "",
		sessionId: "",
		teacherId: "",
	});
	const [replyText, setReplyText] = useState<Record<string, string>>({});

	const { data: enrollments } = api.class.getMyEnrolled.useQuery();
	const {
		data: queries,
		isLoading: qLoading,
		refetch: refetchQ,
	} = api.query.getMine.useQuery();
	const {
		data: discrepancies,
		isLoading: dLoading,
		refetch: refetchD,
	} = api.discrepancy.getMine.useQuery();
	const { data: allAttendance } = api.attendance.getMyAllAttendance.useQuery();

	const createQuery = api.query.create.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			setOpen(false);
			setQForm({ classId: "", description: "", subject: "", teacherId: "" });
			void refetchQ();
			toast.success("Query submitted!");
		},
	});

	const createDisc = api.discrepancy.create.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			setDiscOpen(false);
			setDForm({ classId: "", reason: "", sessionId: "", teacherId: "" });
			void refetchD();
			toast.success("Discrepancy reported!");
		},
	});

	const reply = api.query.reply.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: (_, vars) => {
			setReplyText((p) => ({ ...p, [vars.queryId]: "" }));
			void refetchQ();
			toast.success("Reply sent!");
		},
	});

	const sessionsForClass =
		allAttendance?.filter((a) => a.classId === dForm.classId) ?? [];

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h1 className="font-black text-3xl text-slate-900">
						Queries & Discrepancies
					</h1>
					<p className="mt-1 text-slate-500 text-sm">
						Submit questions or report attendance issues
					</p>
				</div>
				<div className="flex gap-2">
					{/* DISCREPANCY DIALOG */}
					<Dialog onOpenChange={setDiscOpen} open={discOpen}>
						<DialogTrigger asChild>
							<Button
								className="border-red-200 text-red-600 hover:bg-red-50"
								size="sm"
								variant="outline"
							>
								⚠️ Report Discrepancy
							</Button>
						</DialogTrigger>
						<DialogContent className="sm:max-w-md">
							<DialogHeader>
								<DialogTitle>Report Attendance Discrepancy</DialogTitle>
							</DialogHeader>
							<div className="space-y-4 py-2">
								<div className="space-y-1.5">
									<Label className="text-slate-500 text-xs">Class *</Label>
									<Select
										onValueChange={(v) => {
											const enr = enrollments?.find((e) => e.class.id === v);
											setDForm((p) => ({
												...p,
												classId: v,
												teacherId: enr?.class.teacher?.id ?? "",
											}));
										}}
										value={dForm.classId}
									>
										<SelectTrigger className="border-slate-200">
											<SelectValue placeholder="Select class" />
										</SelectTrigger>
										<SelectContent>
											{enrollments?.map((e) => (
												<SelectItem key={e.class.id} value={e.class.id}>
													{e.class.name}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1.5">
									<Label className="text-slate-500 text-xs">Session *</Label>
									<Select
										onValueChange={(v) =>
											setDForm((p) => ({ ...p, sessionId: v }))
										}
										value={dForm.sessionId}
									>
										<SelectTrigger className="border-slate-200">
											<SelectValue placeholder="Select session" />
										</SelectTrigger>
										<SelectContent>
											{sessionsForClass.map((a) => (
												<SelectItem key={a.session.id} value={a.session.id}>
													{a.session.date} — {a.session.sessionType}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1.5">
									<Label className="text-slate-500 text-xs">Reason *</Label>
									<Textarea
										className="resize-none border-slate-200"
										onChange={(e) =>
											setDForm((p) => ({ ...p, reason: e.target.value }))
										}
										placeholder="Explain why you believe your attendance is incorrect..."
										rows={3}
										value={dForm.reason}
									/>
								</div>
								<Button
									className="w-full border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700"
									disabled={
										!dForm.classId ||
										!dForm.sessionId ||
										!dForm.reason ||
										!dForm.teacherId ||
										createDisc.isPending
									}
									onClick={() => createDisc.mutate(dForm)}
								>
									{createDisc.isPending
										? "Submitting..."
										: "Submit Discrepancy"}
								</Button>
							</div>
						</DialogContent>
					</Dialog>

					{/* QUERY DIALOG */}
					<Dialog onOpenChange={setOpen} open={open}>
						<DialogTrigger asChild>
							<Button
								className="border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700"
								size="sm"
							>
								<PlusIcon className="mr-1.5 h-4 w-4" /> New Query
							</Button>
						</DialogTrigger>
						<DialogContent className="sm:max-w-md">
							<DialogHeader>
								<DialogTitle>Submit Query</DialogTitle>
							</DialogHeader>
							<div className="space-y-4 py-2">
								<div className="space-y-1.5">
									<Label className="text-slate-500 text-xs">Class *</Label>
									<Select
										onValueChange={(v) => {
											const enr = enrollments?.find((e) => e.class.id === v);
											setQForm((p) => ({
												...p,
												classId: v,
												teacherId: enr?.class.teacher?.id ?? "",
											}));
										}}
										value={qForm.classId}
									>
										<SelectTrigger className="border-slate-200">
											<SelectValue placeholder="Select class" />
										</SelectTrigger>
										<SelectContent>
											{enrollments?.map((e) => (
												<SelectItem key={e.class.id} value={e.class.id}>
													{e.class.name}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1.5">
									<Label className="text-slate-500 text-xs">Subject *</Label>
									<Input
										className="border-slate-200"
										onChange={(e) =>
											setQForm((p) => ({ ...p, subject: e.target.value }))
										}
										placeholder="e.g. Attendance marked wrong on 12 Jan"
										value={qForm.subject}
									/>
								</div>
								<div className="space-y-1.5">
									<Label className="text-slate-500 text-xs">
										Description *
									</Label>
									<Textarea
										className="resize-none border-slate-200"
										onChange={(e) =>
											setQForm((p) => ({ ...p, description: e.target.value }))
										}
										placeholder="Describe your query in detail..."
										rows={4}
										value={qForm.description}
									/>
								</div>
								<Button
									className="w-full border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700"
									disabled={
										!qForm.classId ||
										!qForm.subject ||
										!qForm.description ||
										!qForm.teacherId ||
										createQuery.isPending
									}
									onClick={() => createQuery.mutate(qForm)}
								>
									{createQuery.isPending ? "Submitting..." : "Submit Query"}
								</Button>
							</div>
						</DialogContent>
					</Dialog>
				</div>
			</div>

			<Tabs defaultValue="queries">
				<TabsList className="border border-slate-200 bg-slate-50">
					<TabsTrigger
						className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
						value="queries"
					>
						My Queries
					</TabsTrigger>
					<TabsTrigger
						className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
						value="discrepancies"
					>
						Discrepancies
					</TabsTrigger>
				</TabsList>

				{/* QUERIES */}
				<TabsContent className="mt-5 space-y-4" value="queries">
					{qLoading ? (
						<div className="space-y-3">
							<Skeleton className="h-36 rounded-xl" />
							<Skeleton className="h-36 rounded-xl" />
						</div>
					) : !queries?.length ? (
						<div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 border-dashed py-16 text-center">
							<MessageSquareIcon className="mb-3 h-10 w-10 text-slate-300" />
							<p className="text-slate-400 text-sm">No queries yet</p>
						</div>
					) : (
						queries.map((q) => (
							<div
								className="rounded-2xl border border-slate-200 bg-white p-5"
								key={q.id}
							>
								<div className="mb-3 flex flex-wrap items-start justify-between gap-3">
									<div>
										<div className="flex items-center gap-2">
											<p className="font-bold text-slate-900">{q.subject}</p>
											<Badge
												className={`border text-[10px] capitalize ${STATUS_STYLES[q.status] ?? ""}`}
											>
												{q.status}
											</Badge>
										</div>
										<p className="mt-0.5 text-slate-500 text-xs">
											{q.class.name} · to {q.teacher.name} ·{" "}
											{new Date(q.createdAt).toLocaleDateString("en-IN", {
												day: "numeric",
												month: "short",
											})}
										</p>
									</div>
								</div>
								<p className="mb-3 rounded-lg bg-slate-50 p-3 text-slate-600 text-sm">
									{q.description}
								</p>
								{q.replies.map((r) => (
									<div
										className={`mb-2 rounded-lg p-3 text-sm ${r.sender.role === "teacher" ? "bg-blue-50 text-blue-900" : "bg-slate-50 text-slate-700"}`}
										key={r.id}
									>
										<p className="mb-1 font-semibold text-[10px] text-slate-400 uppercase">
											{r.sender.name}
										</p>
										{r.message}
									</div>
								))}
								{q.status === "pending" && (
									<div className="mt-3 flex gap-2">
										<Input
											className="border-slate-200 text-sm"
											onChange={(e) =>
												setReplyText((p) => ({ ...p, [q.id]: e.target.value }))
											}
											onKeyDown={(e) => {
												if (e.key === "Enter" && replyText[q.id]?.trim()) {
													e.preventDefault();
													reply.mutate({
														message: replyText[q.id]!,
														queryId: q.id,
													});
												}
											}}
											placeholder="Add a follow-up..."
											value={replyText[q.id] ?? ""}
										/>
										<Button
											className="shrink-0 border-0 bg-blue-600 text-white hover:bg-blue-700"
											disabled={!replyText[q.id]?.trim() || reply.isPending}
											onClick={() =>
												reply.mutate({
													message: replyText[q.id]!,
													queryId: q.id,
												})
											}
											size="icon"
										>
											<SendIcon className="h-4 w-4" />
										</Button>
									</div>
								)}
							</div>
						))
					)}
				</TabsContent>

				{/* DISCREPANCIES */}
				<TabsContent className="mt-5 space-y-4" value="discrepancies">
					{dLoading ? (
						<div className="space-y-3">
							<Skeleton className="h-28 rounded-xl" />
							<Skeleton className="h-28 rounded-xl" />
						</div>
					) : !discrepancies?.length ? (
						<div className="rounded-2xl border border-slate-200 border-dashed py-16 text-center">
							<p className="text-slate-400 text-sm">
								No discrepancies reported
							</p>
						</div>
					) : (
						discrepancies.map((d) => (
							<div
								className="rounded-2xl border border-slate-200 bg-white p-5"
								key={d.id}
							>
								<div className="mb-2 flex flex-wrap items-start justify-between gap-3">
									<div>
										<div className="flex items-center gap-2">
											<p className="font-bold text-slate-900">
												Attendance Dispute
											</p>
											<Badge
												className={`border text-[10px] capitalize ${STATUS_STYLES[d.status] ?? ""}`}
											>
												{d.status}
											</Badge>
										</div>
										<p className="mt-0.5 text-slate-500 text-xs">
											{d.class.name} · {d.session.date} ·{" "}
											<span className="capitalize">
												{d.session.sessionType}
											</span>
										</p>
									</div>
								</div>
								<p className="rounded-lg bg-slate-50 p-3 text-slate-600 text-sm">
									{d.reason}
								</p>
								{d.resolution && (
									<p className="mt-3 rounded-lg bg-emerald-50 p-2 text-emerald-600 text-xs">
										✓ Resolution: {d.resolution}
									</p>
								)}
							</div>
						))
					)}
				</TabsContent>
			</Tabs>
		</div>
	);
}
