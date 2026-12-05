import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RV SpendWise | Smart Personal Finance Manager",
  description:
    "Manage expenses, track income, set budgets, analyze spending, and achieve your savings goals with RV SpendWise.",
  openGraph: {
    title: "RV SpendWise",
    description:
      "Your personal finance companion. Track, manage, and grow your money smarter.",
    url: "https://rv-spend-wise.vercel.app",
    siteName: "RV SpendWise",
    type: "website",
    images: ["/rvws-logo.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
