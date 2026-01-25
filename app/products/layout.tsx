import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Product Management",
};

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
