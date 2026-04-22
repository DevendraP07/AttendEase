import { redirect } from "next/navigation";
import { AppNavbar } from "@/components/app-navbar";
import { getSession } from "@/server/better-auth/server";

export default async function StudentLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await getSession();
	if (!session?.user) redirect("/login");
	//ts-expect-error — additionalFields
	const role = session.user.role as string;
	if (role !== "student") redirect("/Teacher/dashboard");

	return (
		<div className="min-h-screen bg-slate-50">
			<AppNavbar
				user={{ email: session.user.email, name: session.user.name, role }}
			/>
			<main className="mx-auto max-w-7xl px-4 py-6 md:px-6">{children}</main>
		</div>
	);
}
