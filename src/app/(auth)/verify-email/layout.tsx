import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Confirm your email address to activate your Subsight account.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
