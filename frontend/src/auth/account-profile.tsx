import { ChevronDown, LogOut, UserRound } from "lucide-react";
import type { User } from "next-auth";
import { signOutOfKanban } from "./server/actions";
import "./account-profile.css";

export function AccountProfile({ user }: { user: Pick<User, "name" | "email"> }) {
  const name = user.name?.trim();
  const email = user.email?.trim();
  const displayName = name || email || "Signed-in account";
  const initials = (name || email || "").split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0]).join("").toUpperCase();
  const avatar = initials || <UserRound size={18} />;

  return (
    <>
      <button
        type="button"
        className="profile-trigger"
        popoverTarget="account-profile"
        aria-label={`Profile for ${displayName}`}
      >
        <span className="profile-avatar" aria-hidden="true">{avatar}</span>
        <span className="profile-trigger-name">{displayName}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      <section
        id="account-profile"
        className="profile-panel"
        popover="auto"
        aria-labelledby="profile-heading"
      >
        <h2 id="profile-heading">Profile</h2>
        <div className="profile-identity">
          <span className="profile-avatar" aria-hidden="true">{avatar}</span>
          <div>
            <p className="profile-name">{displayName}</p>
            {email && email !== displayName && <p className="profile-email">{email}</p>}
          </div>
        </div>
        <dl className="profile-provider">
          <dt>Sign-in provider</dt>
          <dd>ThunderID</dd>
        </dl>
        <form className="profile-actions" action={signOutOfKanban}>
          <button type="submit" className="button button-neutral">
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </form>
      </section>
    </>
  );
}
