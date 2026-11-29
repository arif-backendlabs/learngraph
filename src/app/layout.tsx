import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "LearnGraph", template: "%s | LearnGraph" },
  description: "Learn consistent hashing with a private learner profile and a reviewed numerical walkthrough.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><a className="skip-link" href="#main">Skip to content</a>{children}</body>
    </html>
  );
}
