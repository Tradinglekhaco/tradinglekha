import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminClientLayout } from "./admin-client-layout";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getUser();
  if (!user) {
    redirect("/auth/login");
  }
  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  return <AdminClientLayout user={user}>{children}</AdminClientLayout>;
}
