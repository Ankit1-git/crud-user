import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "User Profiles CRUD | Next.js & PostgreSQL",
  description:
    "Create, view, update, and delete user profiles with image uploads backed by PostgreSQL.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
