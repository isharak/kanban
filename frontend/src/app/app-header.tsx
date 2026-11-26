import { Columns3 } from "lucide-react";
import type { User } from "next-auth";
import { AccountProfile } from "../auth/account-profile";

export function AppHeader({ account }: { account: User | null }) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand">
          <span className="brand-mark"><Columns3 size={20} strokeWidth={2.2} aria-hidden="true" /></span>
          Kanban
        </div>
        {account && <AccountProfile user={account} />}
      </div>
    </header>
  );
}
