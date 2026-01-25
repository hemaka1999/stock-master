import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bills",
};

export default function BillsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
