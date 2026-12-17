import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Playground · MT UI",
  robots: { index: false, follow: true },
};

export default function PlaygroundLayout({ children }: { children: React.ReactNode }) {
  return children;
}
