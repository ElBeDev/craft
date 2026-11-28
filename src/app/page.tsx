import { redirect } from "next/navigation";

// El proxy manda a /sign-in si no hay sesión.
export default function Home() {
  redirect("/dashboard");
}
