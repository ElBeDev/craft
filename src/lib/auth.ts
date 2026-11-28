import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { db, schema } from "@/db";

const DAY = 60 * 60 * 24;

/**
 * Crea la instancia de Better Auth.
 *
 * La app usa `auth` (registro desactivado). Los scripts de usuarios usan
 * `createAuth({ allowSignUp: true })`, que nunca se monta en una ruta HTTP:
 * `disableSignUp` también bloquea las llamadas desde el servidor.
 */
export function createAuth({ allowSignUp = false }: { allowSignUp?: boolean } = {}) {
  return betterAuth({
    appName: "Craft",
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: !allowSignUp,
      minPasswordLength: 8,
    },
    // Solo se entra con nombre de usuario; el correo es interno (<usuario>@craft.invalid).
    disabledPaths: ["/sign-in/email"],
    session: {
      expiresIn: 30 * DAY,
      updateAge: DAY,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    rateLimit: {
      storage: "database",
      customRules: {
        "/sign-in/username": { window: 60, max: 5 },
      },
    },
    advanced: {
      // Vercel pone la IP real del cliente en x-real-ip.
      ipAddress: { ipAddressHeaders: ["x-real-ip"] },
    },
    plugins: [username(), nextCookies()], // nextCookies siempre al final
  });
}

export const auth = createAuth();
