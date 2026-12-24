import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ToastProvider } from "@/components/ToastProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { KhidmatAssistant } from "@/components/KhidmatAssistant";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Khidmat — Blood Donation in Karachi",
  description:
    "Hospital-verified blood requests and private donor visit scheduling in Karachi.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#A81632",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen flex flex-col bg-[#FFFFFF] md:bg-[#F1F5F9] text-[#132238] antialiased selection:bg-[#A81632] selection:text-white">
        <ToastProvider />
        <Navbar />
        <div className="flex-1 flex flex-col">{children}</div>
        <KhidmatAssistant />
        <Footer />
      </body>
    </html>
  );
}
