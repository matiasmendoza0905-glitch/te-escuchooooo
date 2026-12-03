import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TE ESCUCHO — Tu mundo, sin límites",
  description: "Asistente inteligente por voz para personas ciegas y con discapacidad visual: conversa, lee textos, reconoce objetos, mapea tu hogar y te orienta dentro y fuera de casa.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#49336D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
