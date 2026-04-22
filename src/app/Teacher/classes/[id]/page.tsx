"use client";

import { ArrowLeftIcon, Trash2Icon, UserPlusIcon } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { toast } from "sonner";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";

type Props = { params: Promise<{ id: string }> };

export default function ClassDetailPage({ params }: Props) {
	const { id } = use(params);
	const [email, setEmail] = useState("");
	const { data: cls, isLoading, refetch } = api.class.getById.useQuery({ id });

	const enroll = api.class.enrollStudent.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			setEmail("");
			void refetch();
			toast.success("Student enrolled!");
		},
	});

	const remove = api.class.removeStudent.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			void refetch();
			toast.success("Student removed.");
		},
	});

	if (isLoading)
		return (
			<div className="space-y-4">
				<Skeleton className="h-8 w-48" />
				<Skeleton className="h-64 w-full rounded-xl" />
			</div>
		);
	if (!cls)
		return (
			<div className="py-20 text-center text-slate-400">Class not found</div>
		);

	return (
		<div className="space-y-6">
			<div className="flex items-center gap-3">
				<Link href="/Teacher/classes">
					<Button
						className="border-slate-200 text-slate-600 hover:bg-slate-50"
						size="sm"
						variant="outline"
					>
						<ArrowLeftIcon className="mr-1.5 h-4 w-4" /> Back
					</Button>
				</Link>
			</div>

			<div className="rounded-2xl border border-slate-200 bg-white p-6">
				<div className="flex flex-wrap items-start justify-between gap-4">
					<div>
						<h1 className="font-black text-2xl text-slate-900">{cls.name}</h1>
						<p className="mt-1 text-slate-500 text-sm">
							{cls.subject}
							{cls.section ? ` · Section ${cls.section}` : ""}
						</p>
						{cls.department && (
							<p className="mt-0.5 text-slate-400 text-xs">{cls.department}</p>
						)}
					</div>
					<div className="flex gap-3">
						<Badge className="border-blue-200 bg-blue-50 text-blue-700">
							{cls.enrollments.length} students
						</Badge>
						<Badge className="border-slate-200 bg-slate-50 text-slate-600">
							Min {cls.lowAttendanceThreshold}%
						</Badge>
					</div>
				</div>
			</div>

			{/* ENROLL STUDENT */}
			<div className="rounded-2xl border border-slate-200 bg-white p-6">
				<h2 className="mb-4 font-bold text-base text-slate-900">
					Enroll Student
				</h2>
				<div className="flex gap-3">
					<div className="flex-1 space-y-1.5">
						<Label className="text-slate-500 text-xs">Student Email *</Label>
						<Input
							className="border-slate-200"
							onChange={(e) => setEmail(e.target.value)}
							placeholder="student@school.edu"
							type="email"
							value={email}
						/>
					</div>
					<div className="flex items-end">
						<Button
							className="border-0 bg-blue-600 text-white hover:bg-blue-700"
							disabled={!email || enroll.isPending}
							onClick={() =>
								enroll.mutate({ classId: id, studentEmail: email })
							}
						>
							<UserPlusIcon className="mr-2 h-4 w-4" />
							{enroll.isPending ? "Enrolling..." : "Enroll"}
						</Button>
					</div>
				</div>
			</div>

			{/* STUDENTS LIST */}
			<div className="rounded-2xl border border-slate-200 bg-white p-6">
				<h2 className="mb-4 font-bold text-base text-slate-900">
					Enrolled Students
				</h2>
				{cls.enrollments.length === 0 ? (
					<p className="py-8 text-center text-slate-400 text-sm">
						No students enrolled yet
					</p>
				) : (
					<div className="space-y-2">
						{cls.enrollments.map((enr) => (
							<div
								className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
								key={enr.id}
							>
								<div className="flex items-center gap-3">
									<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 font-bold text-blue-700 text-xs">
										{enr.student.name.charAt(0).toUpperCase()}
									</div>
									<div>
										<p className="font-semibold text-slate-900 text-sm">
											{enr.student.name}
										</p>
										<p className="text-slate-500 text-xs">
											{enr.student.email}
										</p>
									</div>
								</div>
								<div className="flex items-center gap-3">
									{enr.student.enrollmentId && (
										<Badge className="border-slate-200 bg-white text-[10px] text-slate-500">
											{enr.student.enrollmentId}
										</Badge>
									)}
									<AlertDialog>
										<AlertDialogTrigger asChild>
											<Button
												className="h-7 w-7 border-red-100 p-0 text-red-400 hover:bg-red-50"
												size="sm"
												variant="outline"
											>
												<Trash2Icon className="h-3 w-3" />
											</Button>
										</AlertDialogTrigger>
										<AlertDialogContent>
											<AlertDialogHeader>
												<AlertDialogTitle>
													Remove {enr.student.name}?
												</AlertDialogTitle>
												<AlertDialogDescription>
													This will unenroll the student from this class.
												</AlertDialogDescription>
											</AlertDialogHeader>
											<AlertDialogFooter>
												<AlertDialogCancel>Cancel</AlertDialogCancel>
												<AlertDialogAction
													className="border-0 bg-red-500 text-white hover:bg-red-600"
													onClick={() =>
														remove.mutate({
															classId: id,
															studentId: enr.student.id,
														})
													}
												>
													Remove
												</AlertDialogAction>
											</AlertDialogFooter>
										</AlertDialogContent>
									</AlertDialog>
								</div>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
