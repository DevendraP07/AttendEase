"use client";

import { MegaphoneIcon, SendIcon } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc/react";

export default function TeacherAnnouncementsPage() {
	const [selectedClass, setSelectedClass] = useState("");
	const [title, setTitle] = useState("");
	const [content, setContent] = useState("");

	const { data: classes } = api.class.getMine.useQuery();
	const {
		data: announcements,
		isLoading,
		refetch,
	} = api.announcement.getByClass.useQuery(
		{ classId: selectedClass },
		{ enabled: !!selectedClass },
	);

	const create = api.announcement.create.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			setTitle("");
			setContent("");
			void refetch();
			toast.success("Announcement sent to all students!");
		},
	});

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-black text-3xl text-slate-900">Announcements</h1>
				<p className="mt-1 text-slate-500 text-sm">
					Send announcements to your class
				</p>
			</div>

			{/* CREATE */}
			<div className="rounded-2xl border border-slate-200 bg-white p-6">
				<h2 className="mb-4 font-bold text-base text-slate-900">
					New Announcement
				</h2>
				<div className="space-y-4">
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
						<Label className="text-slate-500 text-xs">Title *</Label>
						<Input
							className="border-slate-200"
							onChange={(e) => setTitle(e.target.value)}
							placeholder="Announcement title"
							value={title}
						/>
					</div>
					<div className="space-y-1.5">
						<Label className="text-slate-500 text-xs">Message *</Label>
						<Textarea
							className="resize-none border-slate-200"
							onChange={(e) => setContent(e.target.value)}
							placeholder="Write your announcement here..."
							rows={4}
							value={content}
						/>
					</div>
					<Button
						className="border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700"
						disabled={!selectedClass || !title || !content || create.isPending}
						onClick={() =>
							create.mutate({ classId: selectedClass, content, title })
						}
					>
						<SendIcon className="mr-2 h-4 w-4" />
						{create.isPending ? "Sending..." : "Send to All Students"}
					</Button>
				</div>
			</div>

			{/* HISTORY */}
			{selectedClass && (
				<div>
					<h2 className="mb-4 font-bold text-base text-slate-900">
						Announcement History
					</h2>
					{isLoading ? (
						<div className="space-y-3">
							<Skeleton className="h-24 rounded-xl" />
							<Skeleton className="h-24 rounded-xl" />
						</div>
					) : !announcements?.length ? (
						<div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 border-dashed py-16 text-center">
							<MegaphoneIcon className="mb-3 h-10 w-10 text-slate-300" />
							<p className="text-slate-400 text-sm">
								No announcements yet for this class
							</p>
						</div>
					) : (
						<div className="space-y-3">
							{announcements.map((ann) => (
								<div
									className="rounded-xl border border-slate-200 bg-white p-5"
									key={ann.id}
								>
									<div className="mb-2 flex items-start justify-between">
										<p className="font-bold text-slate-900">{ann.title}</p>
										<p className="text-slate-400 text-xs">
											{new Date(ann.createdAt).toLocaleDateString("en-IN", {
												day: "numeric",
												month: "short",
												year: "numeric",
											})}
										</p>
									</div>
									<p className="text-slate-600 text-sm leading-relaxed">
										{ann.content}
									</p>
								</div>
							))}
						</div>
					)}
				</div>
			)}
		</div>
	);
}
