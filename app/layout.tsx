import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-primary"
});

export const metadata: Metadata = {
  title: "Motivasi Harmoni Alam",
  description:
    "Video kata-kata motivasi dengan latar belakang hutan dan sungai yang damai."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={poppins.variable}>{children}</body>
    </html>
  );
}
