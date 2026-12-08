import { redirect } from "next/navigation";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = (await searchParams) || {};
  const query = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (typeof val === "string") {
      query.set(key, val);
    } else if (Array.isArray(val) && val[0]) {
      query.set(key, val[0]);
    }
  }
  const qs = query.toString();
  redirect(qs ? `/pricing/checkout?${qs}` : "/pricing/checkout");
}
