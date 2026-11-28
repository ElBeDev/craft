/**
 * Administración de usuarios de Craft (no hay registro público).
 *
 *   npm run user:create   -- <usuario> <contraseña> [nombre]
 *   npm run user:list
 *   npm run user:password -- <usuario> <nueva-contraseña>
 *   npm run user:delete   -- <usuario>   (borra también sus diseños)
 *
 * Usa la misma base de datos que la app (DATABASE_URL de .env.local).
 */
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

async function main() {
  // Se importan después de cargar .env.local.
  const { eq } = await import("drizzle-orm");
  const { db, schema } = await import("@/db");
  const { createAuth } = await import("@/lib/auth");

  const [command, ...args] = process.argv.slice(2);

  const findByUsername = async (username: string) =>
    (await db.select().from(schema.user).where(eq(schema.user.username, username.toLowerCase())).limit(1))[0];

  switch (command) {
    case "create": {
      const [username, password, ...nameParts] = args;
      if (!username || !password) throw new Error("Uso: user:create -- <usuario> <contraseña> [nombre]");
      if (await findByUsername(username)) throw new Error(`El usuario "${username}" ya existe.`);
      // Instancia con registro habilitado: solo existe dentro de este script.
      const auth = createAuth({ allowSignUp: true });
      const { user } = await auth.api.signUpEmail({
        body: {
          username,
          password,
          name: nameParts.join(" ") || username,
          email: `${username.toLowerCase()}@craft.invalid`,
        },
      });
      // signUpEmail crea una sesión que el script no necesita.
      await db.delete(schema.session).where(eq(schema.session.userId, user.id));
      console.log(`✓ Usuario creado: ${username}`);
      break;
    }
    case "list": {
      const rows = await db
        .select({ username: schema.user.username, name: schema.user.name, createdAt: schema.user.createdAt })
        .from(schema.user)
        .orderBy(schema.user.createdAt);
      if (!rows.length) console.log("No hay usuarios.");
      for (const r of rows) console.log(`${r.username}\t${r.name}\t${r.createdAt.toISOString()}`);
      break;
    }
    case "password": {
      const [username, password] = args;
      if (!username || !password) throw new Error("Uso: user:password -- <usuario> <nueva-contraseña>");
      if (password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
      const user = await findByUsername(username);
      if (!user) throw new Error(`No existe el usuario "${username}".`);
      const ctx = await createAuth().$context;
      await ctx.internalAdapter.updatePassword(user.id, await ctx.password.hash(password));
      // Cierra todas sus sesiones abiertas.
      await db.delete(schema.session).where(eq(schema.session.userId, user.id));
      console.log(`✓ Contraseña actualizada para ${username}; sus sesiones se cerraron.`);
      break;
    }
    case "delete": {
      const [username] = args;
      if (!username) throw new Error("Uso: user:delete -- <usuario>");
      const user = await findByUsername(username);
      if (!user) throw new Error(`No existe el usuario "${username}".`);
      // Las sesiones, cuentas y diseños se borran en cascada.
      await db.delete(schema.user).where(eq(schema.user.id, user.id));
      console.log(`✓ Usuario ${username} eliminado junto con sus datos.`);
      break;
    }
    default:
      throw new Error("Comandos: create | list | password | delete");
  }
}

main().catch((err) => {
  console.error(`✗ ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
