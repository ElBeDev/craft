import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Craft", template: "%s · Craft" },
  description: "Tu estudio de diseño en la web.",
  robots: { index: false, follow: false },
};

/**
 * Meta 13: pone el tema (claro u oscuro) en <html> antes del primer pintado,
 * para que no haya destello. Preferencia en localStorage (ver src/lib/theme.ts);
 * en modo Sistema sigue al sistema operativo y se sincroniza entre pestañas.
 */
const THEME_SCRIPT = `(function(){try{var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function a(){var p=null;try{p=localStorage.getItem("craft:theme")}catch(e){}d.setAttribute("data-theme",p==="light"||p==="dark"?p:m.matches?"dark":"light")}a();m.addEventListener("change",a);addEventListener("storage",function(e){if(e.key==="craft:theme")a()})}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: el script cambia data-theme antes de que React hidrate.
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
