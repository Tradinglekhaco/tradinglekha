import { redirect } from "next/navigation";

export default function CheckoutPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  redirect("/pricing/checkout");
}
