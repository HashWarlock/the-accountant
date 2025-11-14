import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Wallet Copilot - TEE-Secured Wallet Infrastructure",
  description: "Enterprise-grade AI-powered deterministic wallet infrastructure powered by Phala Network's Intel TDX TEE technology",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased font-text">
        {children}
      </body>
    </html>
  );
}
