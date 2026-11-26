import { SignIn } from "../auth/sign-in";
import { getSignedInUser, thunderIdConfigured } from "../auth/server/auth";
import Board from "../board/client/board";
import { AppHeader } from "./app-header";

export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const user = await getSignedInUser();
  const { error } = await searchParams;

  return (
    <>
      <AppHeader account={user} />
      {user ? <Board /> : <SignIn configured={thunderIdConfigured} failed={Boolean(error)} />}
    </>
  );
}
