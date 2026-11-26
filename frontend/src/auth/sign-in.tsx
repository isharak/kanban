import { LockKeyhole } from "lucide-react";
import { signInWithThunderId } from "./server/actions";
import "./sign-in.css";

export function SignIn({ configured, failed }: { configured: boolean; failed: boolean }) {
  return (
    <main className="sign-in-page">
      <section className="sign-in-panel" aria-labelledby="sign-in-heading">
        <div className="sign-in-icon"><LockKeyhole size={22} aria-hidden="true" /></div>
        <h1 id="sign-in-heading">Sign in to Kanban</h1>
        <p>Use your ThunderID account to open the shared project board.</p>
        <form action={signInWithThunderId}>
          <button type="submit" className="button button-primary" disabled={!configured}>
            Sign in with ThunderID
          </button>
        </form>
        {!configured && <p className="sign-in-feedback" role="status">ThunderID setup is required to sign in.</p>}
        {configured && failed && <p className="sign-in-feedback" role="alert">Sign-in failed. Please try again.</p>}
      </section>
    </main>
  );
}
