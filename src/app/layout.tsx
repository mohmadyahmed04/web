import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import "./globals.css";

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-arabic",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "SUB ZERO X OS — Strategic Business Operating System",
  description:
    "From Strategy to Execution. Central daily B2B operating system for SUB ZERO X commercial refrigeration manufacturing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmArabic.variable} ${inter.variable} dark`}
      suppressHydrationWarning
    >
      <body className="antialiased min-h-screen bg-[#0B1220] text-[#F8FAFC] selection:bg-[#38BDF8]/30 selection:text-[#F8FAFC]">
        {children}
      </body>
    </html>
  );
}
