import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/SignInForm";
import { getAdminState } from "@/lib/admin-auth";
import { localAdminUserId } from "@/lib/db";
import { first, type RawParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const sp = await searchParams;
  const local = localAdminUserId() !== null;
  // Local test mode only: ?preview=form shows the sign-in form so the accessibility tests can check it.
  const preview = local && first(sp.preview) === "form";
  const state = await getAdminState();
  if (state.kind === "admin" && !preview) redirect("/admin");
  return (
    <>
      <h1>Admin sign-in</h1>
      {local && !preview ? (
        <p className="note">
          Local test mode is on. <Link href="/admin">Open the admin page</Link>.
        </p>
      ) : (
        <>
          <p>This page is for the site owner. Sign in with the email and password of your admin account.</p>
          <SignInForm />
        </>
      )}
    </>
  );
}
