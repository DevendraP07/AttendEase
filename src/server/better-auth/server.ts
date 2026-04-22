import { headers } from "next/headers";
import { auth } from "@/server/better-auth/config";

export async function getSession() {
	return auth.api.getSession({
		headers: await headers(),
	});
}
