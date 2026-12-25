import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getPool } from "./db";

export const auth = betterAuth({
  database: getPool(),
  secret: process.env.BETTER_AUTH_SECRET || process.env.ADMIN_SESSION_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 6,
  },
  socialProviders: {},
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
