"use client";

import { BellOffIcon, CheckCheckIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";

const TYPE_ICONS: Record<string, string> = {
	absence: "🚫",
	announcement: "📢",
	low_attendance: "⚠️",
	query: "💬",
	system: "🔔",
};

const TYPE_BG: Record<string, string> = {
	absence: "bg-red-50 text-red-600",
	announcement: "bg-purple-50 text-purple-600",
	low_attendance: "bg-amber-50 text-amber-600",
	query: "bg-blue-50 text-blue-600",
	system: "bg-slate-50 text-slate-500",
};

export default function NotificationsPage() {
	const {
		data: notifications,
		isLoading,
		refetch,
	} = api.notification.getAll.useQuery();

	const markRead = api.notification.markRead.useMutation({
		onSuccess: () => void refetch(),
	});

	const markAllRead = api.notification.markAllRead.useMutation({
		onSuccess: () => {
			void refetch();
			toast.success("All notifications marked as read");
		},
	});

	const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h1 className="font-black text-3xl text-slate-900">Notifications</h1>
					<p className="mt-1 text-slate-500 text-sm">
						{unreadCount > 0 ? `${unreadCount} unread` : "All caught up!"}
					</p>
				</div>
				<div className="flex items-center gap-2">
					{unreadCount > 0 && (
						<Badge className="border-0 bg-blue-600 px-3 text-white">
							{unreadCount}
						</Badge>
					)}
					<Button
						className="border-slate-200 text-slate-600 hover:bg-slate-50"
						disabled={unreadCount === 0 || markAllRead.isPending}
						onClick={() => markAllRead.mutate()}
						size="sm"
						variant="outline"
					>
						<CheckCheckIcon className="mr-1.5 h-4 w-4" /> Mark all read
					</Button>
				</div>
			</div>

			{isLoading ? (
				<div className="space-y-3">
					<Skeleton className="h-20 rounded-2xl" />
					<Skeleton className="h-20 rounded-2xl" />
					<Skeleton className="h-20 rounded-2xl" />
					<Skeleton className="h-20 rounded-2xl" />
				</div>
			) : !notifications?.length ? (
				<div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 border-dashed py-20 text-center">
					<BellOffIcon className="mb-3 h-10 w-10 text-slate-300" />
					<p className="text-slate-400 text-sm">No notifications yet</p>
				</div>
			) : (
				<div className="space-y-2">
					{notifications.map((n) => (
						<div
							className={`rounded-2xl border p-4 transition ${!n.isRead ? "border-blue-200 bg-blue-50/60" : "border-slate-100 bg-white"}`}
							key={n.id}
						>
							<div className="flex items-start gap-3">
								<div
									className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg ${TYPE_BG[n.type] ?? "bg-slate-50 text-slate-500"}`}
								>
									{TYPE_ICONS[n.type] ?? "🔔"}
								</div>
								<div className="min-w-0 flex-1">
									<div className="flex items-start justify-between gap-2">
										<div>
											<p
												className={`font-bold text-sm ${!n.isRead ? "text-slate-900" : "text-slate-600"}`}
											>
												{n.title}
											</p>
											<p
												className={`mt-0.5 text-sm ${!n.isRead ? "text-slate-700" : "text-slate-400"}`}
											>
												{n.message}
											</p>
										</div>
										<div className="flex shrink-0 items-center gap-2">
											{!n.isRead && (
												<span className="h-2 w-2 rounded-full bg-blue-600" />
											)}
											<p className="text-[11px] text-slate-400">
												{new Date(n.createdAt).toLocaleDateString("en-IN", {
													day: "numeric",
													hour: "2-digit",
													minute: "2-digit",
													month: "short",
												})}
											</p>
										</div>
									</div>
									{!n.isRead && (
										<button
											className="mt-1.5 font-medium text-[11px] text-blue-600 transition hover:text-blue-700"
											onClick={() => markRead.mutate({ id: n.id })}
											type="button"
										>
											Mark as read
										</button>
									)}
								</div>
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	);
}
