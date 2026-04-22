"use client";

import { PencilIcon, SaveIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";

export default function TeacherProfilePage() {
	const [editing, setEditing] = useState(false);
	const [form, setForm] = useState({ department: "", name: "", phone: "" });

	const { data: profile, isLoading, refetch } = api.profile.getMe.useQuery();

	useEffect(() => {
		if (profile) {
			setForm({
				department: profile.department ?? "",
				name: profile.name ?? "",
				phone: profile.phone ?? "",
			});
		}
	}, [profile]);

	const update = api.profile.update.useMutation({
		onError: (e) => toast.error(e.message),
		onSuccess: () => {
			setEditing(false);
			void refetch();
			toast.success("Profile updated!");
		},
	});

	const initials = (profile?.name ?? "?")
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);

	if (isLoading) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-40 w-full rounded-2xl" />
				<Skeleton className="h-56 w-full rounded-2xl" />
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-2xl space-y-6">
			{/* HEADER */}
			<Card className="overflow-hidden border-slate-200">
				<div className="h-20 bg-gradient-to-r from-blue-600 to-cyan-500" />
				<CardContent className="px-6 pt-0 pb-5">
					<div className="-mt-8 flex flex-wrap items-end justify-between gap-4">
						<div className="flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-white bg-blue-100 font-black text-blue-700 text-xl shadow-sm">
							{initials}
						</div>
						<div className="flex gap-2 pb-1">
							{editing ? (
								<div className="flex gap-2">
									<Button
										className="h-8 border-0 bg-blue-600 font-semibold text-white text-xs hover:bg-blue-700"
										disabled={update.isPending}
										onClick={() =>
											update.mutate({
												department: form.department || undefined,
												name: form.name || undefined,
												phone: form.phone || undefined,
											})
										}
										size="sm"
									>
										<SaveIcon className="mr-1.5 h-3.5 w-3.5" />
										{update.isPending ? "Saving..." : "Save"}
									</Button>
									<Button
										className="h-8 border-slate-200 text-slate-500 text-xs"
										onClick={() => setEditing(false)}
										size="sm"
										variant="outline"
									>
										<XIcon className="h-3.5 w-3.5" />
									</Button>
								</div>
							) : (
								<Button
									className="h-8 border-slate-200 text-slate-600 text-xs hover:bg-slate-50"
									onClick={() => setEditing(true)}
									size="sm"
									variant="outline"
								>
									<PencilIcon className="mr-1.5 h-3.5 w-3.5" /> Edit
								</Button>
							)}
						</div>
					</div>
					<div className="mt-3">
						<div className="flex flex-wrap items-center gap-2">
							<h1 className="font-black text-slate-900 text-xl">
								{profile?.name}
							</h1>
							<Badge className="border-0 bg-blue-100 text-[10px] text-blue-700 capitalize">
								{profile?.role}
							</Badge>
						</div>
						<p className="mt-0.5 text-slate-500 text-sm">{profile?.email}</p>
					</div>
				</CardContent>
			</Card>

			{/* DETAILS */}
			<Card className="border-slate-200">
				<CardHeader className="pb-2">
					<CardTitle className="text-base text-slate-900">
						Profile Details
					</CardTitle>
				</CardHeader>
				<CardContent>
					{editing ? (
						<div className="space-y-4">
							<div className="grid grid-cols-2 gap-3">
								<div className="space-y-1.5">
									<Label className="text-slate-500 text-xs">Full Name</Label>
									<Input
										className="border-slate-200"
										onChange={(e) =>
											setForm((p) => ({ ...p, name: e.target.value }))
										}
										value={form.name}
									/>
								</div>
								<div className="space-y-1.5">
									<Label className="text-slate-500 text-xs">Phone</Label>
									<Input
										className="border-slate-200"
										onChange={(e) =>
											setForm((p) => ({ ...p, phone: e.target.value }))
										}
										placeholder="+91 XXXXX XXXXX"
										value={form.phone}
									/>
								</div>
							</div>
							<div className="space-y-1.5">
								<Label className="text-slate-500 text-xs">Department</Label>
								<Input
									className="border-slate-200"
									onChange={(e) =>
										setForm((p) => ({ ...p, department: e.target.value }))
									}
									placeholder="Computer Science"
									value={form.department}
								/>
							</div>
						</div>
					) : (
						<div className="grid grid-cols-2 gap-5">
							{[
								{ label: "Email", value: profile?.email },
								{ label: "Phone", value: profile?.phone },
								{ label: "Department", value: profile?.department },
								{ label: "Employee ID", value: profile?.employeeId },
								{ label: "Role", value: profile?.role },
								{
									label: "Member Since",
									value: profile?.createdAt
										? new Date(profile.createdAt).toLocaleDateString("en-IN", {
												day: "numeric",
												month: "long",
												year: "numeric",
											})
										: undefined,
								},
							].map((f) => (
								<div key={f.label}>
									<p className="text-slate-400 text-xs uppercase tracking-wide">
										{f.label}
									</p>
									<p className="mt-1 font-semibold text-slate-900 text-sm capitalize">
										{f.value ?? (
											<span className="font-normal text-slate-300 italic">
												Not provided
											</span>
										)}
									</p>
								</div>
							))}
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
