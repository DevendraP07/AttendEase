"use client";

import { BookOpenIcon, PlusIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";

type ClassForm = {
	department: string;
	name: string;
	section: string;
	subject: string;
	threshold: string;
};

const EMPTY: ClassForm = {
	department: "",
	name: "",
	section: "",
	subject: "",
	threshold: "75",
};

export default function TeacherClassesPage() {
	const [open, setOpen] = useState(false);
	const [form, setForm] = useState<ClassForm>(EMPTY);

	const { data: classes, isLoading, refetch } = api.class.getMine.useQuery();

	const create = api.class.create.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			setOpen(false);
			setForm(EMPTY);
			void refetch();
			toast.success("Class created!");
		},
	});

	function set(key: keyof ClassForm, val: string) {
		setForm((p) => ({ ...p, [key]: val }));
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h1 className="font-black text-3xl text-slate-900">My Classes</h1>
					<p className="mt-1 text-slate-500 text-sm">
						Manage your classes and enrolled students
					</p>
				</div>
				<Dialog onOpenChange={setOpen} open={open}>
					<DialogTrigger asChild>
						<Button className="border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700">
							<PlusIcon className="mr-2 h-4 w-4" /> Create Class
						</Button>
					</DialogTrigger>
					<DialogContent className="sm:max-w-md">
						<DialogHeader>
							<DialogTitle className="text-slate-900">
								Create New Class
							</DialogTitle>
						</DialogHeader>
						<div className="space-y-4 py-2">
							<div className="grid grid-cols-2 gap-3">
								<div className="space-y-1.5">
									<Label>Class Name *</Label>
									<Input
										className="border-slate-200"
										onChange={(e) => set("name", e.target.value)}
										placeholder="CS101"
										value={form.name}
									/>
								</div>
								<div className="space-y-1.5">
									<Label>Subject *</Label>
									<Input
										className="border-slate-200"
										onChange={(e) => set("subject", e.target.value)}
										placeholder="Data Structures"
										value={form.subject}
									/>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div className="space-y-1.5">
									<Label>Section</Label>
									<Input
										className="border-slate-200"
										onChange={(e) => set("section", e.target.value)}
										placeholder="A"
										value={form.section}
									/>
								</div>
								<div className="space-y-1.5">
									<Label>Department</Label>
									<Input
										className="border-slate-200"
										onChange={(e) => set("department", e.target.value)}
										placeholder="Computer Science"
										value={form.department}
									/>
								</div>
							</div>
							<div className="space-y-1.5">
								<Label>Low Attendance Threshold (%)</Label>
								<Input
									className="border-slate-200"
									max="100"
									min="1"
									onChange={(e) => set("threshold", e.target.value)}
									placeholder="75"
									type="number"
									value={form.threshold}
								/>
							</div>
							<Button
								className="w-full border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700"
								disabled={!form.name || !form.subject || create.isPending}
								onClick={() =>
									create.mutate({
										department: form.department || undefined,
										lowAttendanceThreshold: Number(form.threshold) || 75,
										name: form.name,
										section: form.section || undefined,
										subject: form.subject,
									})
								}
							>
								{create.isPending ? "Creating..." : "Create Class"}
							</Button>
						</div>
					</DialogContent>
				</Dialog>
			</div>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<Skeleton className="h-40 rounded-xl" />
					<Skeleton className="h-40 rounded-xl" />
					<Skeleton className="h-40 rounded-xl" />
				</div>
			) : !classes?.length ? (
				<div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 border-dashed py-20 text-center">
					<BookOpenIcon className="mb-3 h-10 w-10 text-slate-300" />
					<p className="font-medium text-slate-500 text-sm">No classes yet</p>
					<p className="mt-1 text-slate-400 text-xs">
						Create your first class to get started
					</p>
				</div>
			) : (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{classes.map((cls) => (
						<Link href={`/Teacher/classes/${cls.id}`} key={cls.id}>
							<Card className="cursor-pointer border-slate-200 bg-white transition hover:border-blue-300 hover:shadow-md">
								<CardHeader className="pb-2">
									<div className="flex items-start justify-between">
										<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl">
											📚
										</div>
										<Badge className="border-blue-200 bg-blue-50 text-[10px] text-blue-700">
											Active
										</Badge>
									</div>
									<CardTitle className="mt-3 text-base text-slate-900">
										{cls.name}
									</CardTitle>
									<p className="text-slate-500 text-xs">
										{cls.subject}
										{cls.section ? ` · Section ${cls.section}` : ""}
									</p>
								</CardHeader>
								<CardContent>
									{cls.department && (
										<p className="mb-3 text-slate-400 text-xs">
											{cls.department}
										</p>
									)}
									<div className="flex items-center justify-between">
										<div className="flex items-center gap-1.5 text-slate-600 text-sm">
											<UsersIcon className="h-4 w-4" />
											<span>{cls.enrollments.length} students</span>
										</div>
										<p className="text-slate-400 text-xs">
											Min {cls.lowAttendanceThreshold}%
										</p>
									</div>
								</CardContent>
							</Card>
						</Link>
					))}
				</div>
			)}
		</div>
	);
}
