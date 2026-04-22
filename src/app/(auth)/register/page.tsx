"use client";

import {
	BookOpenIcon,
	EyeIcon,
	EyeOffIcon,
	GraduationCapIcon,
	Loader2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/server/better-auth/client";

type Role = "teacher" | "student";

export default function RegisterPage() {
	const router = useRouter();
	const [loading, setLoading] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const [role, setRole] = useState<Role>("teacher");
	const [form, setForm] = useState({
		name: "",
		email: "",
		password: "",
		phone: "",
		department: "",
		employeeId: "",
		enrollmentId: "",
	});

	function set(key: string, val: string) {
		setForm((p) => ({ ...p, [key]: val }));
	}

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (form.password.length < 8) {
			toast.error("Password must be at least 8 characters");
			return;
		}
		if (!/[A-Z]/.test(form.password)) {
			toast.error("Password must include an uppercase letter");
			return;
		}
		if (!/[0-9]/.test(form.password)) {
			toast.error("Password must include a number");
			return;
		}
		if (!/[^A-Za-z0-9]/.test(form.password)) {
			toast.error("Password must include a special character");
			return;
		}
		setLoading(true);
		try {
			const { error } = await authClient.signUp.email({
				name: form.name,
				email: form.email,
				password: form.password,
				// @ts-expect-error — additionalFields
				role,
				phone: form.phone,
				department: form.department,
				employeeId: role === "teacher" ? form.employeeId : undefined,
				enrollmentId: role === "student" ? form.enrollmentId : undefined,
			});
			if (error) {
				toast.error(error.message ?? "Registration failed");
				return;
			}
			toast.success("Account created! Please sign in.");
			router.push("/login");
		} catch {
			toast.error("Something went wrong. Please try again.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-white to-cyan-50 px-4 py-10">
			<div className="w-full max-w-lg">
				<div className="mb-8 text-center">
					<Link className="mb-5 inline-flex items-center gap-2.5" href="/">
						<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-black text-lg text-white">
							A
						</div>
						<span className="font-bold text-slate-900 text-xl">
							Attend<span className="text-blue-600">Ease</span>
						</span>
					</Link>
					<h1 className="font-black text-2xl text-slate-900">
						Create your account
					</h1>
					<p className="mt-1 text-slate-500 text-sm">Join AttendEase today</p>
				</div>
				<Card className="border-slate-200 shadow-sm">
					<CardHeader className="pb-2">
						<CardTitle className="text-slate-900 text-xl">Register</CardTitle>
						<CardDescription>
							Fill in your details to get started
						</CardDescription>
					</CardHeader>
					<CardContent>
						{/* ROLE SELECTOR */}
						<div className="mb-5 grid grid-cols-2 gap-2">
							{[
								{
									icon: BookOpenIcon,
									label: "Teacher",
									value: "teacher" as Role,
								},
								{
									icon: GraduationCapIcon,
									label: "Student",
									value: "student" as Role,
								},
							].map((r) => (
								<button
									className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 font-semibold text-sm transition ${role === r.value ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500 hover:border-blue-300"}`}
									key={r.value}
									onClick={() => setRole(r.value)}
									type="button"
								>
									<r.icon className="h-4 w-4" />
									{r.label}
								</button>
							))}
						</div>

						<form className="space-y-4" onSubmit={handleSubmit}>
							<div className="grid grid-cols-2 gap-3">
								<div className="space-y-1.5">
									<Label>Full Name *</Label>
									<Input
										className="border-slate-200"
										onChange={(e) => set("name", e.target.value)}
										placeholder="Jane Doe"
										required
										value={form.name}
									/>
								</div>
								<div className="space-y-1.5">
									<Label>Email *</Label>
									<Input
										className="border-slate-200"
										onChange={(e) => set("email", e.target.value)}
										placeholder="you@school.edu"
										required
										type="email"
										value={form.email}
									/>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div className="space-y-1.5">
									<Label>Phone</Label>
									<Input
										className="border-slate-200"
										onChange={(e) => set("phone", e.target.value)}
										placeholder="+91 XXXXX XXXXX"
										value={form.phone}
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
								<Label>
									{role === "teacher" ? "Employee ID *" : "Enrollment ID *"}
								</Label>
								<Input
									className="border-slate-200"
									onChange={(e) =>
										set(
											role === "teacher" ? "employeeId" : "enrollmentId",
											e.target.value,
										)
									}
									placeholder={role === "teacher" ? "EMP-001" : "STU-2024-001"}
									required
									value={
										role === "teacher" ? form.employeeId : form.enrollmentId
									}
								/>
							</div>
							<div className="space-y-1.5">
								<Label>Password *</Label>
								<div className="relative">
									<Input
										className="border-slate-200 pr-10"
										onChange={(e) => set("password", e.target.value)}
										placeholder="Min 8 chars, uppercase, number, special"
										required
										type={showPassword ? "text" : "password"}
										value={form.password}
									/>
									<button
										className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
										onClick={() => setShowPassword((p) => !p)}
										type="button"
									>
										{showPassword ? (
											<EyeOffIcon className="h-4 w-4" />
										) : (
											<EyeIcon className="h-4 w-4" />
										)}
									</button>
								</div>
							</div>
							<Button
								className="w-full border-0 bg-blue-600 font-semibold text-white hover:bg-blue-700"
								disabled={loading}
								type="submit"
							>
								{loading ? (
									<>
										<Loader2Icon className="mr-2 h-4 w-4 animate-spin" />{" "}
										Creating account...
									</>
								) : (
									"Create Account"
								)}
							</Button>
						</form>
						<p className="mt-4 text-center text-slate-500 text-sm">
							Already have an account?{" "}
							<Link
								className="font-medium text-blue-600 transition hover:text-blue-700"
								href="/login"
							>
								Sign in
							</Link>
						</p>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
