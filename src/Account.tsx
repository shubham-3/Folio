import React, { useState, useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { UserRound, LogOut, ArrowRight } from "lucide-react";
import { client } from "./cloud";

function useAccount() {
  const [user, set] = useState<User | null | undefined>(
    client ? undefined : null,
  );
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_, session) =>
      set(session?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}
export function AccountLink() {
  const user = useAccount();
  return (
    <a className="accountLink" href={user ? "/profile" : "/login"}>
      <UserRound />
      {user ? "Profile" : "Log in"}
    </a>
  );
}
export function Profile({ logo }: { logo: React.ReactNode }) {
  const user = useAccount();
  useEffect(() => {
    document.title = "My profile | Folio";
  }, []);
  return (
    <div className="workspace">
      <div className="line">
        {logo}
        <a href="/dashboard">My resumes →</a>
      </div>
      {user ? (
        <Details key={user.id} user={user} />
      ) : (
        <div className="panel account">
          {user === undefined ? (
            "Loading profile…"
          ) : (
            <>
              <h1>My profile</h1>
              <p>Log in to manage your Folio account.</p>
              <a href="/login">
                Log in <ArrowRight />
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
function Details({ user }: { user: User }) {
  const [name, setName] = useState<string>(user.user_metadata.full_name || "");
  const [role, setRole] = useState<string>(user.user_metadata.job_title || "");
  const [message, notify] = useState(""),
    [busy, wait] = useState(false);
  async function submit(logout: boolean) {
    if (!client || busy) return;
    wait(true);
    notify("");
    try {
      if (logout) {
        const { error } = await client.auth.signOut({ scope: "local" });
        if (error) throw error;
        location.assign("/");
      } else {
        const { error } = await client.auth.updateUser({
          data: { full_name: name.trim(), job_title: role.trim() },
        });
        if (error) throw error;
        notify("Profile saved.");
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : "Please try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <form
      className="panel account profilePanel"
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
    >
      <div className="profileHead">
        <span>
          {(name.trim() || user.email || "F").slice(0, 1).toUpperCase()}
        </span>
        <h1>My profile</h1>
      </div>
      <p>
        These details belong to your account. Editing them leaves your resumes
        unchanged.
      </p>
      <label>
        Full name
        <input
          maxLength={100}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Job title
        <input
          maxLength={120}
          autoComplete="organization-title"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        />
      </label>
      <label>
        Email address
        <input readOnly value={user.email || ""} />
      </label>
      <p role="status">{message}</p>
      <div className="line">
        <button className="primary" disabled={busy}>
          Save changes
        </button>
        <button type="button" disabled={busy} onClick={() => submit(true)}>
          <LogOut />
          Sign out
        </button>
      </div>
    </form>
  );
}
