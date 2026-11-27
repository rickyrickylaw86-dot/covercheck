import type { Metadata } from "next";
import "./globals.css";
import { PracticeProvider } from "@/components/PracticeContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "CoverCheck — E&O-Safe Admin Desk for Insurance Agents",
  description:
    "Automated policy & renewal checking, side-by-side quote comparison packs, and self-serve COI compliance & ACORD 25 issuance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <PracticeProvider>
          <AppShell>{children}</AppShell>
        </PracticeProvider>
      </body>
    </html>
  );
}
