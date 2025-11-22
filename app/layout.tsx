import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Simple Conversational AI",
  description: "A minimal ElevenLabs Conversational AI example with Next.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
