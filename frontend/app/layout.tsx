import type { Metadata } from "next";
import { LocaleDocument } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "LinkedIn Clone",
  description: "A professional networking project",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body><LocaleDocument />{children}</body>
    </html>
  );
}
