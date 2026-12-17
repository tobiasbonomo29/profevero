import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { DemoBar } from "@/components/DemoBar";
import { IS_DEMO } from "@/lib/config";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Pausas Activas · Profe Veru",
  description: "Cápsulas de pausas activas, movilidad y bienestar para tu equipo.",
};

export const viewport: Viewport = { themeColor: "#0B5C55" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${nunito.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        {IS_DEMO && <DemoBar />}
      </body>
    </html>
  );
}
