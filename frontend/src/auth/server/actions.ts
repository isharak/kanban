"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut, thunderIdConfigured } from "./auth";

export async function signInWithThunderId() {
  if (!thunderIdConfigured) redirect("/");

  try {
    await signIn("thunderid", { redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/?error=SignIn");
    throw error;
  }
}

export async function signOutOfKanban() {
  await signOut({ redirectTo: "/" });
}
