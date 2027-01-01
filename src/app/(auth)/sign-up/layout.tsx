import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free Subsight account with email and password or Google.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
