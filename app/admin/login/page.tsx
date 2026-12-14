import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/SignInForm";
import { getAdminState } from "@/lib/admin-auth";
import { localAdminUserId } from "@/lib/db";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  const state = await getAdminState();
  if (state.kind === "admin") redirect("/admin");
  const local = localAdminUserId() !== null;
  return (
    <>
      <h1>Admin sign-in</h1>
      {local ? (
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
