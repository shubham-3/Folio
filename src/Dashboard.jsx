import React, { useEffect, useState, useRef } from "react";
import { Brand, Sheet } from "./Site";
import { client, loadCloud, deleteCloud, sync, upload } from "./cloud";
import { backup, list, remove, save, parse } from "./library";
import { blank } from "./data";
import {
  Plus,
  Copy,
  Trash2,
  Pencil,
  CloudUpload,
  Download,
  Import,
  Cloud,
  Monitor,
  FileText,
} from "lucide-react";

export function Login() {
  const [message, notify] = useState(""),
    [signup, mode] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!client) {
      notify("Cloud sign-in is not configured. Guest mode is available.");
      return;
    }
    const fields = Object.fromEntries(new FormData(e.target));
    notify("Connecting…");
    try {
      const { data, error } = signup
        ? await client.auth.signUp({
            ...fields,
            options: { emailRedirectTo: location.origin + "/dashboard" },
          })
        : await client.auth.signInWithPassword(fields);
      if (error) throw error;
      if (data.session) location.assign("/dashboard");
      else notify("Check your inbox to confirm your email, then sign in.");
    } catch (err) {
      notify(err.message);
    }
  }
  return (
    <div className="workspace">
      <Brand />
      <form className="account panel" onSubmit={submit}>
        <h1>{signup ? "Create an account" : "Welcome back"}</h1>
        <p>
          Sign in to manage cloud resumes. Browser drafts stay on this device
          until you choose to upload a copy.
        </p>
        <label>
          Email
          <input required name="email" type="email" autoComplete="email" />
        </label>
        <label>
          Password
          <input
            required
            name="password"
            minLength={6}
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        <p role="status">{message}</p>
        <button className="primary">
          {signup ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          onClick={() => {
            mode(!signup);
            notify("");
          }}
        >
          {signup ? "Already registered? Sign in" : "Create account"}
        </button>
        <p>
          <a href="/dashboard">Continue as guest →</a>
        </p>
      </form>
    </div>
  );
}
export function Dashboard({ Paper }) {
  const [local, refresh] = useState(list),
    [remote, cloud] = useState([]),
    [email, user] = useState(""),
    [msg, tell] = useState(""),
    [search, filter] = useState("");
  const file = useRef(),
    paste = useRef();
  async function run(fn) {
    try {
      tell("");
      await fn();
      refresh(list());
      if (client) {
        const { data } = await client.auth.getSession();
        user(data.session?.user.email || "");
        cloud(data.session ? await loadCloud() : []);
      }
    } catch (e) {
      tell(e.message);
    }
  }
  useEffect(() => {
    run(() => {});
  }, []);
  const create = (d) => {
    let id = crypto.randomUUID();
    save(id, parse(d));
    return id;
  };
  async function read(f) {
    if (!f) return;
    if (f.size > 10000000) throw Error("Choose a file under 10 MB.");
    try {
      const d = f.name.endsWith(".json")
        ? parse(JSON.parse(await f.text()))
        : await (await import("./documents")).extract(f);
      create(d);
      tell("Imported a new draft. Review the details before exporting.");
    } catch (e) {
      throw Error(
        "Could not import this file. Choose a valid Folio backup, text-based PDF or DOCX.",
      );
    }
  }
  function card(row, online) {
    const { id, d, revision, updated } = row;
    const path = "/builder/" + (online ? "cloud/" : "") + id;
    const actions = [
      [
        "Rename",
        Pencil,
        async () => {
          let title = prompt("Resume name", d.title)?.trim();
          if (title) {
            let next = { ...d, title };
            if (online) await sync(id, next, revision);
            else save(id, next);
          }
        },
      ],
      [
        "Duplicate",
        Copy,
        async () => {
          const next = { ...d, title: d.title + " copy" };
          if (online) await upload(next);
          else create(next);
        },
      ],
      ["Download backup", Download, () => backup(d)],
      ...(!online && email
        ? [
            [
              "Copy to cloud",
              CloudUpload,
              async () => {
                await upload(d);
                tell(
                  "Private cloud copy created. Open the cloud version to sync changes.",
                );
              },
            ],
          ]
        : []),
      [
        "Delete",
        Trash2,
        async () => {
          if (
            confirm(
              "Delete “" +
                d.title +
                "” from " +
                (online ? "your account" : "this browser") +
                "?",
            )
          ) {
            if (online) await deleteCloud(id, revision);
            else remove(id);
          }
        },
      ],
    ];
    return (
      <div key={id} className="panel min-w-0">
        <a href={path}>
          <div className="mini">
            {d.first || d.last || d.role ? (
              <Sheet
                Paper={Paper}
                theme={{ name: d.template, color: d.color }}
                resume={d}
              />
            ) : (
              <FileText />
            )}
          </div>
          <h2 className="truncate">{d.title}</h2>
        </a>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          {online ? <Cloud /> : <Monitor />}
          {online ? "Cloud" : "Local"} ·{" "}
          {new Date(updated).toLocaleDateString()}
        </div>
        <div className="flex flex-wrap mt-3">
          {actions.map(([name, Icon, fn]) => (
            <button
              key={name}
              title={name}
              aria-label={name}
              onClick={() => run(fn)}
            >
              <Icon />
              {name === "Copy to cloud" && name}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="workspace">
      <div className="line flex-wrap gap-3">
        <Brand />
        <a href="/templates">Templates</a>
        {email ? (
          <>
            <a href="/profile">Profile</a>
            <button
              onClick={() =>
                run(async () => {
                  await client.auth.signOut();
                })
              }
            >
              Sign out · {email}
            </button>
          </>
        ) : (
          <a className="outline" href="/login">
            Sign in
          </a>
        )}
      </div>
      <div className="line flex-wrap gap-3 mt-12">
        <h1>My resumes</h1>
        <div className="flex gap-2 flex-wrap">
          <input
            type="file"
            hidden
            ref={file}
            accept=".json,.pdf,.docx"
            onChange={(e) => {
              let f = e.target.files[0];
              e.target.value = "";
              run(() => read(f));
            }}
          />
          <button onClick={() => file.current.click()}>
            <Import />
            Import file
          </button>
          <button onClick={() => paste.current.showModal()}>Paste text</button>
          <button
            className="primary"
            onClick={() =>
              run(() => location.assign("/builder/" + create(blank)))
            }
          >
            <Plus />
            New resume
          </button>
        </div>
      </div>
      <p>
        {email
          ? "Open a cloud copy to sync edits across devices."
          : "Guest resumes stay in this browser. Sign in to save a private cloud copy."}{" "}
        Import a PDF, DOCX or JSON backup.
      </p>
      <input
        className="max-w-sm"
        aria-label="Search resumes"
        placeholder="Search resumes"
        value={search}
        onChange={(e) => filter(e.target.value)}
      />
      <p role="status">{msg}</p>
      <div className="grid! grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6! library">
        {[...remote.map((r) => [r, true]), ...local.map((r) => [r, false])]
          .filter(([r]) =>
            r.d.title.toLowerCase().includes(search.toLowerCase()),
          )
          .map(([r, on]) => card(r, on))}
      </div>
      {!remote.length && !local.length && (
        <div className="panel text-center">
          <h2>Your first resume starts here</h2>
          <a href="/templates">Explore six templates →</a>
        </div>
      )}
      <dialog ref={paste}>
        <h2>Import profile text</h2>
        <p>
          Paste your LinkedIn profile or resume. Put your name on the first
          line. Check the imported draft for errors.
        </p>
        <textarea rows={10} />
        <button onClick={() => paste.current.close()}>Cancel</button>
        <button
          className="primary"
          onClick={() =>
            run(async () => {
              create(
                (await import("./documents")).fromText(
                  paste.current.querySelector("textarea").value,
                ),
              );
              paste.current.close();
            })
          }
        >
          Import draft
        </button>
      </dialog>
    </div>
  );
}
export function CloudEditor({ App, id }) {
  const [row, select] = useState(),
    [error, fail] = useState("");
  useEffect(() => {
    loadCloud(id)
      .then((r) =>
        r[0]
          ? select(r[0])
          : fail("Sign in with the account that owns this resume."),
      )
      .catch((e) => fail(e.message));
  }, [id]);
  return row ? (
    <App row={row} />
  ) : (
    <div className="workspace">
      {error || "Opening resume…"} <a href="/dashboard">My resumes</a>
    </div>
  );
}
