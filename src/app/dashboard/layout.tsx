import { DashboardClientLayout } from "./client-layout";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <DashboardClientLayout>
      {children}
    </DashboardClientLayout>
  );
}
