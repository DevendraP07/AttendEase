import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { env } from "@/env";
import { db } from "@/server/db";

export const auth = betterAuth({
	secret: env.BETTER_AUTH_SECRET,
	baseURL: env.BETTER_AUTH_URL,
	database: drizzleAdapter(db, { provider: "pg" }),
	user: {
		additionalFields: {
			role: { type: "string", required: true },
			employeeId: { type: "string", required: false },
			enrollmentId: { type: "string", required: false },
			phone: { type: "string", required: false },
			department: { type: "string", required: false },
			isActive: { type: "boolean", required: false },
		},
	},
	emailAndPassword: { enabled: true },
});

export type Session = typeof auth.$Infer.Session;
