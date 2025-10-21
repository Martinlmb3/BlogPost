import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/general/Navbar";
import { AuthProvider } from "@/components/general/AuthProvider";
import { Footer } from "@/components/general/Footer";
import { ThemeProvider } from "@/lib/theme-context";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BlogPost",
  description: "Create, Post and Share you beatiful pictures",
  icons: {
    icon: '/BlogPost - Logo.svg',
    apple: '/BlogPost - Logo.svg',
    shortcut: '/BlogPost - Logo.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthProvider>
      <html lang="en">
        <head>
        <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet"/>
        </head>
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased w-full bg-gray-50 dark:bg-gray-950 text-foreground`}
        >
          <ThemeProvider>
            <Navbar />
            <div className="px-4 sm:px-6 lg:px-8">
              <main className="container mx-auto px-4 py-16">
              {children}
              </main>
            </div>
            <Footer />
          </ThemeProvider>
        </body>
      </html>
    </AuthProvider>
  );
}
