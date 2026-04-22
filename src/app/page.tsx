import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
	const features = [
		{
			emoji: "📋",
			title: "One-Click Attendance",
			desc: "Mark entire class attendance in seconds with bulk actions or individual selections.",
		},
		{
			emoji: "📊",
			title: "Real-time Analytics",
			desc: "Live dashboards with attendance trends, charts, and export capabilities.",
		},
		{
			emoji: "🔔",
			title: "Automated Alerts",
			desc: "Instant notifications for absences and low attendance below your set threshold.",
		},
		{
			emoji: "📱",
			title: "QR Code Scanning",
			desc: "Students scan QR codes for fast, contactless attendance marking.",
		},
		{
			emoji: "📁",
			title: "Report Generation",
			desc: "Download daily, weekly, and monthly reports in PDF or Excel format.",
		},
		{
			emoji: "💬",
			title: "Query Management",
			desc: "Students raise discrepancies; teachers resolve them — all tracked in one place.",
		},
	];

	const stats = [
		{ label: "Teachers", value: "10K+" },
		{ label: "Students Tracked", value: "500K+" },
		{ label: "Sessions Logged", value: "2M+" },
		{ label: "Accuracy Rate", value: "99.8%" },
	];

	return (
		<div className="min-h-screen bg-white font-sans">
			{/* NAV */}
			<nav className="sticky top-0 z-50 border-slate-100 border-b bg-white/90 backdrop-blur-md">
				<div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
					<Link className="flex items-center gap-2.5" href="/">
						<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 font-black text-sm text-white">
							A
						</div>
						<span className="font-bold text-lg text-slate-900">
							Attend<span className="text-blue-600">Ease</span>
						</span>
					</Link>
					<div className="flex items-center gap-2.5">
						<Button
							asChild
							className="text-slate-600 hover:bg-slate-50"
							size="sm"
							variant="ghost"
						>
							<Link href="/login">Sign In</Link>
						</Button>
						<Button
							asChild
							className="border-0 bg-blue-600 text-white hover:bg-blue-700"
							size="sm"
						>
							<Link href="/register">Get Started</Link>
						</Button>
					</div>
				</div>
			</nav>

			{/* HERO */}
			<section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-cyan-50 px-6 py-24 md:py-32">
				<div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.04)_1px,transparent_1px)] bg-[size:48px_48px]" />
				<div className="relative mx-auto max-w-5xl text-center">
					<div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 font-semibold text-blue-700 text-xs">
						<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-500" />
						Trusted by 10,000+ educators worldwide
					</div>
					<h1 className="mb-6 font-black text-5xl text-slate-900 leading-tight tracking-tight md:text-6xl">
						Attendance tracking,{" "}
						<span className="text-blue-600">reimagined</span>
					</h1>
					<p className="mx-auto mb-10 max-w-2xl text-lg text-slate-500 leading-relaxed">
						AttendEase helps teachers record, monitor, and analyze attendance
						with precision — while keeping students informed and engaged through
						real-time notifications.
					</p>
					<div className="flex flex-wrap justify-center gap-3">
						<Button
							asChild
							className="h-12 border-0 bg-blue-600 px-8 font-semibold text-base text-white shadow-blue-100 shadow-lg hover:bg-blue-700"
							size="lg"
						>
							<Link href="/register">Start for Free →</Link>
						</Button>
						<Button
							asChild
							className="h-12 border-slate-200 px-8 text-base text-slate-700 hover:bg-slate-50"
							size="lg"
							variant="outline"
						>
							<Link href="/login">Sign In</Link>
						</Button>
					</div>
				</div>
			</section>

			{/* STATS */}
			<div className="border-slate-100 border-y bg-slate-50">
				<div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-12 md:grid-cols-4">
					{stats.map((s) => (
						<div className="text-center" key={s.label}>
							<p className="font-black text-3xl text-blue-600">{s.value}</p>
							<p className="mt-1 text-slate-500 text-sm">{s.label}</p>
						</div>
					))}
				</div>
			</div>

			{/* FEATURES */}
			<section className="px-6 py-24">
				<div className="mx-auto max-w-7xl">
					<div className="mb-14 text-center">
						<p className="mb-3 font-bold text-blue-600 text-xs uppercase tracking-widest">
							Platform Features
						</p>
						<h2 className="font-black text-4xl text-slate-900">
							Everything you need to manage attendance
						</h2>
						<p className="mx-auto mt-4 max-w-lg text-base text-slate-500">
							From recording to reporting — AttendEase covers every step of the
							attendance lifecycle.
						</p>
					</div>
					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{features.map((f) => (
							<div
								className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition-all hover:-translate-y-1 hover:shadow-blue-50 hover:shadow-md"
								key={f.title}
							>
								<div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl">
									{f.emoji}
								</div>
								<h3 className="mb-2 font-bold text-slate-900">{f.title}</h3>
								<p className="text-slate-500 text-sm leading-relaxed">
									{f.desc}
								</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* FOR WHOM */}
			<section className="bg-slate-50 px-6 py-24">
				<div className="mx-auto max-w-7xl">
					<div className="mb-14 text-center">
						<p className="mb-3 font-bold text-blue-600 text-xs uppercase tracking-widest">
							Two Roles
						</p>
						<h2 className="font-black text-4xl text-slate-900">
							Built for teachers and students
						</h2>
					</div>
					<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
						{[
							{
								badge: "bg-blue-100 text-blue-700",
								borderTop: "border-t-blue-600",
								cta: "Register as Teacher",
								href: "/register",
								items: [
									"Create and manage multiple classes",
									"Mark attendance via QR, biometric, or manual",
									"Generate daily, weekly & monthly reports",
									"Receive low-attendance alerts automatically",
									"Respond to student queries and discrepancies",
									"Send class-wide announcements",
								],
								role: "Teacher / Instructor",
							},
							{
								badge: "bg-cyan-100 text-cyan-700",
								borderTop: "border-t-cyan-500",
								cta: "Register as Student",
								href: "/register",
								items: [
									"View daily and monthly attendance records",
									"Track attendance percentage with visual charts",
									"Receive instant alerts when marked absent",
									"Get notified when attendance drops below threshold",
									"Report attendance discrepancies to teachers",
									"Submit queries and track resolutions",
								],
								role: "Student / Learner",
							},
						].map((r) => (
							<div
								className={`overflow-hidden rounded-2xl border-4 border-t ${r.borderTop} border-slate-100 bg-white p-8`}
								key={r.role}
							>
								<span
									className={`mb-5 inline-block rounded-full px-3 py-1 font-semibold text-xs ${r.badge}`}
								>
									{r.role}
								</span>
								<ul className="mb-8 space-y-3">
									{r.items.map((item) => (
										<li
											className="flex items-center gap-3 text-slate-700 text-sm"
											key={item}
										>
											<span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-[10px] text-blue-700">
												✓
											</span>
											{item}
										</li>
									))}
								</ul>
								<Button
									asChild
									className="w-full border-0 bg-blue-600 text-white hover:bg-blue-700"
									size="lg"
								>
									<Link href={r.href}>{r.cta}</Link>
								</Button>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* CTA */}
			<section className="bg-blue-600 px-6 py-24 text-center">
				<div className="mx-auto max-w-2xl">
					<h2 className="mb-5 font-black text-4xl text-white">
						Ready to streamline attendance?
					</h2>
					<p className="mb-10 text-blue-100 text-lg">
						Join thousands of educators who save hours every week with
						AttendEase.
					</p>
					<div className="flex flex-wrap justify-center gap-3">
						<Button
							asChild
							className="h-12 border-0 bg-white px-10 font-bold text-base text-blue-700 hover:bg-blue-50"
							size="lg"
						>
							<Link href="/register">Get Started Free</Link>
						</Button>
						<Button
							asChild
							className="h-12 border-blue-400 bg-transparent px-10 text-base text-white hover:bg-blue-700"
							size="lg"
							variant="outline"
						>
							<Link href="/login">Sign In</Link>
						</Button>
					</div>
				</div>
			</section>

			{/* FOOTER */}
			<footer className="border-slate-100 border-t bg-white px-6 py-10">
				<div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5">
					<div className="flex items-center gap-2">
						<div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 font-black text-white text-xs">
							A
						</div>
						<span className="font-bold text-slate-900">
							Attend<span className="text-blue-600">Ease</span>
						</span>
					</div>
					<div className="flex gap-6">
						{["Privacy", "Terms", "Support", "Contact"].map((l) => (
							<a
								className="text-slate-400 text-sm transition hover:text-slate-700"
								href="/"
								key={l}
							>
								{l}
							</a>
						))}
					</div>
					<p className="text-slate-400 text-sm">
						&copy; 2025 AttendEase. All rights reserved.
					</p>
				</div>
			</footer>
		</div>
	);
}
