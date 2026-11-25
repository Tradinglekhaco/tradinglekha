import { redirect } from "next/navigation";

export default async function UsernameRedirectPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const clean = decodeURIComponent(username || "").replace(/^@+/, "");
  redirect(`/@${clean}`);
}
