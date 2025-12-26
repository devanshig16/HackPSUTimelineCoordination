import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HackPSU Timeline Coordination",
  description: "Internal operations coordination system for HackPSU",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-gray-50 text-gray-900">
        {children}
      </body>
    </html>
  );
}

