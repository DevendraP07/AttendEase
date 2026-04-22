"use client";

import { MessageSquareIcon, SendIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/trpc/react";

const STATUS_STYLES: Record<string, string> = {
	pending: "border-amber-200 bg-amber-50 text-amber-700",
	resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export default function TeacherQueriesPage() {
	const [replyText, setReplyText] = useState<Record<string, string>>({});
	const [discResolution, setDiscResolution] = useState<Record<string, string>>(
		{},
	);

	const {
		data: queries,
		isLoading: qLoading,
		refetch: refetchQ,
	} = api.query.getForTeacher.useQuery();
	const {
		data: discrepancies,
		isLoading: dLoading,
		refetch: refetchD,
	} = api.discrepancy.getForTeacher.useQuery();

	const reply = api.query.reply.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: (_, vars) => {
			setReplyText((p) => ({ ...p, [vars.queryId]: "" }));
			void refetchQ();
			toast.success("Reply sent!");
		},
	});

	const resolve = api.query.resolve.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			void refetchQ();
			toast.success("Query resolved!");
		},
	});

	const resolveDisc = api.discrepancy.resolve.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			void refetchD();
			toast.success("Discrepancy resolved!");
		},
	});

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-black text-3xl text-slate-900">
					Queries & Discrepancies
				</h1>
				<p className="mt-1 text-slate-500 text-sm">
					Review and respond to student queries
				</p>
			</div>

			<Tabs defaultValue="queries">
				<TabsList className="border border-slate-200 bg-slate-50">
					<TabsTrigger
						className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
						value="queries"
					>
						Queries
						{(queries?.filter((q) => q.status === "pending").length ?? 0) >
							0 && (
							<Badge className="ml-1.5 border-0 bg-amber-500 px-1.5 text-[10px] text-white">
								{queries?.filter((q) => q.status === "pending").length}
							</Badge>
						)}
					</TabsTrigger>
					<TabsTrigger
						className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm"
						value="discrepancies"
					>
						Discrepancies
						{(discrepancies?.filter((d) => d.status === "pending").length ??
							0) > 0 && (
							<Badge className="ml-1.5 border-0 bg-red-500 px-1.5 text-[10px] text-white">
								{discrepancies?.filter((d) => d.status === "pending").length}
							</Badge>
						)}
					</TabsTrigger>
				</TabsList>

				{/* QUERIES */}
				<TabsContent className="mt-5 space-y-4" value="queries">
					{qLoading ? (
						<div className="space-y-3">
							<Skeleton className="h-40 rounded-xl" />
							<Skeleton className="h-40 rounded-xl" />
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
											{q.student.name} · {q.class.name} ·{" "}
											{new Date(q.createdAt).toLocaleDateString("en-IN", {
												day: "numeric",
												month: "short",
											})}
										</p>
									</div>
									{q.status === "pending" && (
										<Button
											className="h-7 border-emerald-200 text-emerald-700 text-xs hover:bg-emerald-50"
											disabled={resolve.isPending}
											onClick={() => resolve.mutate({ queryId: q.id })}
											size="sm"
											variant="outline"
										>
											Mark Resolved
										</Button>
									)}
								</div>
								<p className="mb-4 rounded-lg bg-slate-50 p-3 text-slate-600 text-sm">
									{q.description}
								</p>
								{q.replies.length > 0 && (
									<div className="mb-3 space-y-2">
										{q.replies.map((r) => (
											<div
												className={`rounded-lg p-3 text-sm ${r.sender.id === q.teacherId ? "bg-blue-50 text-blue-900" : "bg-slate-50 text-slate-700"}`}
												key={r.id}
											>
												<p className="mb-1 font-semibold text-[10px] text-slate-500 uppercase">
													{r.sender.name}
												</p>
												{r.message}
											</div>
										))}
									</div>
								)}
								{q.status === "pending" && (
									<div className="flex gap-2">
										<Input
											className="border-slate-200 text-sm"
											onChange={(e) =>
												setReplyText((p) => ({ ...p, [q.id]: e.target.value }))
											}
											onKeyDown={(e) => {
												if (
													e.key === "Enter" &&
													!e.shiftKey &&
													replyText[q.id]?.trim()
												) {
													e.preventDefault();
													reply.mutate({
														message: replyText[q.id]!,
														queryId: q.id,
													});
												}
											}}
											placeholder="Type your reply..."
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
							<Skeleton className="h-32 rounded-xl" />
							<Skeleton className="h-32 rounded-xl" />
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
								<div className="mb-3 flex flex-wrap items-start justify-between gap-3">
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
											{d.student.name} · {d.class.name} · {d.session.date} ·{" "}
											<span className="capitalize">
												{d.session.sessionType}
											</span>
										</p>
									</div>
								</div>
								<p className="mb-4 rounded-lg bg-slate-50 p-3 text-slate-600 text-sm">
									{d.reason}
								</p>
								{d.status === "pending" && (
									<div className="flex gap-2">
										<Input
											className="border-slate-200 text-sm"
											onChange={(e) =>
												setDiscResolution((p) => ({
													...p,
													[d.id]: e.target.value,
												}))
											}
											placeholder="Resolution note..."
											value={discResolution[d.id] ?? ""}
										/>
										<Button
											className="shrink-0 border-0 bg-blue-600 text-white text-xs hover:bg-blue-700"
											disabled={
												!discResolution[d.id]?.trim() || resolveDisc.isPending
											}
											onClick={() =>
												resolveDisc.mutate({
													discrepancyId: d.id,
													resolution: discResolution[d.id]!,
												})
											}
											size="sm"
										>
											Resolve
										</Button>
									</div>
								)}
								{d.resolution && (
									<p className="mt-3 rounded-lg bg-emerald-50 p-2 text-emerald-600 text-xs">
										✓ {d.resolution}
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
