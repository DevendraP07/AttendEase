"use client";

import {
	BarChart3Icon,
	BellIcon,
	BookOpenIcon,
	CalendarIcon,
	ClipboardListIcon,
	LayoutDashboardIcon,
	LogOutIcon,
	MegaphoneIcon,
	MessageSquareIcon,
	UserIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";

type NavLink = { href: string; icon: React.ElementType; label: string };

const teacherLinks: NavLink[] = [
	{ href: "/Teacher/dashboard", icon: LayoutDashboardIcon, label: "Dashboard" },
	{ href: "/Teacher/classes", icon: BookOpenIcon, label: "Classes" },
	{ href: "/Teacher/attendance", icon: ClipboardListIcon, label: "Attendance" },
	{ href: "/Teacher/reports", icon: BarChart3Icon, label: "Reports" },
	{ href: "/Teacher/queries", icon: MessageSquareIcon, label: "Queries" },
	{ href: "/Teacher/announcements", icon: MegaphoneIcon, label: "Announce" },
];

const studentLinks: NavLink[] = [
	{ href: "/Student/dashboard", icon: LayoutDashboardIcon, label: "Dashboard" },
	{ href: "/Student/attendance", icon: CalendarIcon, label: "Attendance" },
	{ href: "/Student/queries", icon: MessageSquareIcon, label: "Queries" },
	{ href: "/Student/notifications", icon: BellIcon, label: "Notifications" },
];

export function AppNavbar({
	user,
}: {
	user: { email: string; name: string; role: string };
}) {
	const router = useRouter();
	const pathname = usePathname();
	const isTeacher = user.role === "teacher";
	const links = isTeacher ? teacherLinks : studentLinks;

	const { data: unread } = api.notification.getUnreadCount.useQuery();

	const initials = user.name
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);

	async function handleLogout() {
		await authClient.signOut();
		router.push("/login");
	}

	const profileHref = isTeacher ? "/Teacher/profile" : "/Student/profile";
	const notifHref = isTeacher
		? "/Teacher/notifications"
		: "/Student/notifications";

	return (
		<header className="sticky top-0 z-50 border-slate-200 border-b bg-white shadow-sm">
			<div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:px-6">
				{/* LOGO */}
				<Link
					className="mr-6 flex shrink-0 items-center gap-2"
					href={isTeacher ? "/Teacher/dashboard" : "/Student/dashboard"}
				>
					<div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 font-black text-white text-xs">
						A
					</div>
					<span className="hidden font-bold text-base text-slate-900 sm:block">
						Attend<span className="text-blue-600">Ease</span>
					</span>
				</Link>

				{/* NAV */}
				<nav className="flex flex-1 items-center gap-0.5 overflow-x-auto">
					{links.map((link) => {
						const isActive =
							pathname === link.href || pathname.startsWith(`${link.href}/`);
						return (
							<Link
								className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium text-sm transition-all ${isActive ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}
								href={link.href}
								key={link.href}
							>
								<link.icon className="h-3.5 w-3.5" />
								<span className="hidden md:block">{link.label}</span>
							</Link>
						);
					})}
				</nav>

				{/* RIGHT */}
				<div className="ml-3 flex shrink-0 items-center gap-2">
					<Link
						className="relative flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
						href={notifHref}
					>
						<BellIcon className="h-4 w-4" />
						{(unread?.count ?? 0) > 0 && (
							<span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-blue-600 font-bold text-[8px] text-white">
								{(unread?.count ?? 0) > 9 ? "9+" : unread?.count}
							</span>
						)}
					</Link>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<button
								className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 transition hover:bg-slate-50"
								type="button"
							>
								<Avatar className="h-6 w-6">
									<AvatarFallback className="bg-blue-100 font-bold text-[10px] text-blue-700">
										{initials}
									</AvatarFallback>
								</Avatar>
								<span className="hidden max-w-24 truncate font-medium text-slate-700 text-sm md:block">
									{user.name}
								</span>
							</button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="w-52">
							<DropdownMenuLabel className="font-normal">
								<p className="truncate font-semibold text-slate-900 text-sm">
									{user.name}
								</p>
								<p className="truncate text-muted-foreground text-xs">
									{user.email}
								</p>
								<Badge className="mt-1.5 border-0 bg-blue-100 text-[10px] text-blue-700 capitalize">
									{user.role}
								</Badge>
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								className="cursor-pointer"
								onClick={() => router.push(profileHref)}
							>
								<UserIcon className="mr-2 h-4 w-4" /> Profile
							</DropdownMenuItem>
							<DropdownMenuItem
								className="cursor-pointer"
								onClick={() => router.push(notifHref)}
							>
								<BellIcon className="mr-2 h-4 w-4" /> Notifications
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								className="cursor-pointer text-red-500 focus:text-red-500"
								onClick={handleLogout}
							>
								<LogOutIcon className="mr-2 h-4 w-4" /> Log out
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>
		</header>
	);
}
