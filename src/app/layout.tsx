import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AppForge | Turn Ideas Into Apps",
  description: "AI application compiler — natural language to working apps via multi-stage pipeline, validation, repair, and live runtime.",
  keywords: ["AI", "application generator", "compiler", "natural language", "no-code"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
