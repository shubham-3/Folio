import { Profile } from "./Account";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import * as I from "react-icons/fi";
import { sample, blank } from "./data";
import { backup, active, list, migrate, parse, save } from "./library";
import { sync } from "./cloud";
import { Dashboard, Login, CloudEditor } from "./Dashboard";
import { Pages, layout, pdf, filled } from "./pages";
import { Assistant } from "./Assistant";
import { Review, emailOK, phoneOK } from "./Review";
import "./utilities.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";
import "./style.css";
import "./product.css";
import { Site, Brand, themes } from "./Site";

const icons = [
  I.FiUser,
  I.FiAlignLeft,
  I.FiBriefcase,
  I.FiBookOpen,
  I.FiZap,
  I.FiFolder,
  I.FiAward,
];
function move(list, from, to) {
  const next = list.slice();
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
function drag(key, index, onMove) {
  return {
    draggable: true,
    onDragStart: (e) => {
      e.stopPropagation();
      e.dataTransfer.setData(key, String(index));
    },
    onDragOver: (e) => {
      if (e.dataTransfer.types.includes(key)) e.preventDefault();
    },
    onDrop: (e) => {
      e.stopPropagation();
      const from = e.dataTransfer.getData(key);
      if (from !== "") {
        e.preventDefault();
        onMove(+from, index);
      }
    },
  };
}
function Button({ label, icon: Icon, ...props }) {
  return (
    <button title={label} aria-label={label} {...props}>
      <Icon />
    </button>
  );
}
function Paper({ d }) {
  const model = layout(parse(d));
  return (
    <Pages
      d={d}
      model={{ ...model, pages: model.pages.slice(0, 1) }}
      ratio={794 / model.W}
      jump={null}
    />
  );
}
function App({ row }) {
  const online = !!row?.revision;
  const [id] = useState(() => row?.id || crypto.randomUUID());
  const [d, set] = useState(() => {
      const draft = row?.d || parse(sample);
      const chosenColor = new URLSearchParams(window.location.search).get(
        "accent",
      );
      const theme = themes.find(
        (t) =>
          t.name ===
          new URLSearchParams(window.location.search).get("template"),
      );
      return theme
        ? {
            ...draft,
            template: theme.name,
            color: /^#[a-f0-9]{6}$/i.test(chosenColor)
              ? chosenColor
              : theme.color,
          }
        : draft;
    }),
    [open, toggle] = useState(0),
    [design, tab] = useState(false),
    [full, expand] = useState(false),
    [zoom, scale] = useState(1),
    [width, resize] = useState(640),
    [saved, status] = useState("Saving…"),
    [review, check] = useState(false),
    [edit, rename] = useState(false);
  const canvas = useRef(),
    past = useRef([]),
    future = useRef([]),
    revision = useRef(row?.revision),
    pending = useRef(false),
    queue = useRef(Promise.resolve()),
    first = useRef(true);
  const sections = ["Personal details", ...d.order];
  const [ready, fonts] = useState(false);
  useEffect(() => {
    Promise.all([
      document.fonts.load("400 16px Inter"),
      document.fonts.load("700 16px Inter"),
    ])
      .then(() => fonts(true))
      .catch(() => {});
  }, []);
  const model = React.useMemo(() => layout(d), [d, ready]);
  const changed = useRef(d);
  const saveNow = React.useCallback(
    (value) => {
      if (!online) {
        try {
          save(id, value);
          pending.current = false;
          status("Saved locally · " + new Date().toLocaleTimeString());
        } catch {
          pending.current = true;
          status("Save failed · download a backup");
        }
        return;
      }
      queue.current = queue.current.then(async () => {
        try {
          revision.current = await sync(id, value, revision.current);
          if (value === changed.current) {
            pending.current = false;
            status("Cloud saved · " + new Date().toLocaleTimeString());
          }
        } catch (e) {
          status(e.message);
        }
      });
    },
    [online, id],
  );
  function jump(group, field) {
    expand(false);
    tab(false);
    check(false);
    toggle(sections.indexOf(group));
    requestAnimationFrame(() => {
      const el =
        document.getElementById("field-" + field) ||
        document.querySelector(".fields input,.fields textarea");
      el?.focus();
      el?.scrollIntoView({ block: "center" });
    });
  }
  async function exportPdf() {
    try {
      await pdf(model, d);
    } catch (err) {
      if (confirm(err.message + " Open the print dialog?")) window.print();
    }
  }
  useEffect(() => {
    const handler = (e) => {
      if (!e.metaKey && !e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (!["z", "y", "p", "s"].includes(k)) return;
      e.preventDefault();
      if (k === "p") exportPdf();
      else if (k === "s") saveNow(d);
      else if (k === "y" || e.shiftKey) travel(future, past);
      else travel(past, future);
    };
    const warn = (e) => {
      if (pending.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("keydown", handler);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("beforeunload", warn);
    };
  });

  useEffect(() => {
    const observer = new ResizeObserver(([e]) => resize(e.contentRect.width));
    observer.observe(canvas.current);
    window.history.replaceState(
      null,
      "",
      "/builder/" + (online ? "cloud/" : "") + id,
    );
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    changed.current = d;
    if (online && first.current) {
      first.current = false;
      status("Cloud saved");
      return;
    }
    if (!online) {
      saveNow(d);
      return;
    }
    pending.current = true;
    status("Saving…");
    const timer = setTimeout(() => saveNow(d), 550);
    return () => clearTimeout(timer);
  }, [d, online, saveNow]);
  function change(patch) {
    past.current = [...past.current.slice(-79), d];
    future.current = [];
    set(
      patch === blank || patch === sample ? parse(patch) : { ...d, ...patch },
    );
  }
  function travel(from, to) {
    if (from.current.length) {
      to.current.push(d);
      set(from.current.pop());
    }
  }
  function field(k, label, long = false) {
    return (
      <label key={k}>
        {label}
        {long ? (
          <textarea
            rows="6"
            id={"field-" + k}
            value={d[k] || ""}
            onChange={(e) => change({ [k]: e.target.value })}
          />
        ) : (
          <input
            id={"field-" + k}
            onBlur={() => {
              if (
                k === "website" &&
                d.website.trim() &&
                !/^https?:/i.test(d.website)
              )
                change({ website: "https://" + d.website.trim() });
            }}
            value={d[k] || ""}
            onChange={(e) => change({ [k]: e.target.value })}
          />
        )}
        {d[k] &&
          ((k === "email" && !emailOK(d[k])) ||
            (k === "phone" && !phoneOK(d[k]))) && (
            <span className="warning">Check this {k} format</span>
          )}
      </label>
    );
  }
  function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    const image = new Image();
    image.onload = () => {
      const c = document.createElement("canvas"),
        side = Math.min(image.width, image.height);
      c.width = c.height = 420;
      c.getContext("2d").drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) / 2,
        side,
        side,
        0,
        0,
        420,
        420,
      );
      URL.revokeObjectURL(image.src);
      change({ photo: c.toDataURL("image/jpeg", 0.88) });
    };
    image.onerror = () => {
      URL.revokeObjectURL(image.src);
      alert("Choose a valid JPEG, PNG or WebP image.");
    };
    image.src = URL.createObjectURL(file);
  }
  function form(s) {
    if (s === sections[0])
      return (
        <>
          <div className="photo">
            {d.photo ? <img alt="Profile" src={d.photo} /> : <I.FiUser />}
            <label className="upload">
              <I.FiUpload />
              {d.photo ? "Change photo" : "Add photo"}
              <input
                type="file"
                id="field-photo"
                accept="image/png,image/jpeg,image/webp"
                onChange={upload}
              />
            </label>
            {d.photo && (
              <Button
                label="Remove photo"
                icon={I.FiTrash2}
                onClick={() => change({ photo: "" })}
              />
            )}
          </div>
          <div className="grid">
            {field("first", "First name")}
            {field("last", "Last name")}
          </div>
          {field("role", "Job title")}
          <div className="grid">
            {field("email", "Email address")}
            {field("phone", "Phone number")}
            {field("location", "Location")}
            {field("website", "Website")}
          </div>
        </>
      );
    if (s === "Professional summary") return field("summary", "Summary", true);
    if (s === "Skills")
      return field("skills", "Skills (separate with commas)", true);
    const rows = d[s],
      update = (list) => change({ [s]: list });
    return (
      <>
        {rows.map((row, i) => (
          <div
            className="row"
            key={i}
            {...drag("job", i, (a, b) => update(move(rows, a, b)))}
          >
            <div className="line">
              Entry {i + 1}
              <div>
                {[-1, 1].map((n) => (
                  <Button
                    key={n}
                    label={n < 0 ? "Move up" : "Move down"}
                    icon={n < 0 ? I.FiArrowUp : I.FiArrowDown}
                    disabled={!rows[i + n]}
                    onClick={() => {
                      const list = [...rows];
                      list.splice(i + n, 0, ...list.splice(i, 1));
                      update(list);
                    }}
                  />
                ))}
                <Button
                  label="Delete entry"
                  icon={I.FiTrash2}
                  onClick={() => update(rows.filter((_, j) => j !== i))}
                />
              </div>
            </div>
            {[
              "Title",
              s === "Education" ? "School" : "Organization",
              "Dates",
              "Highlights (one per line)",
            ].map((l, j) => {
              const Input = "input";
              const lines = row[3].split("\n");
              function bullets(next) {
                update(
                  rows.map((r, a) =>
                    a === i ? [...r.slice(0, 3), next.join("\n")] : r,
                  ),
                );
              }
              if (j === 3)
                return (
                  <div key="bullets">
                    <p>Highlights · Start with an action verb</p>
                    {lines.map((line, n) => (
                      <div
                        key={n}
                        {...drag("bullet-" + i, n, (a, b) =>
                          bullets(move(lines, a, b)),
                        )}
                      >
                        <div className="format">
                          <button
                            title="Bold bullet"
                            aria-pressed={
                              line.startsWith("**") && line.endsWith("**")
                            }
                            onClick={() =>
                              bullets(
                                lines.map((v, a) =>
                                  a !== n
                                    ? v
                                    : v.startsWith("**") && v.endsWith("**")
                                      ? v.slice(2, -2)
                                      : "**" + v + "**",
                                ),
                              )
                            }
                          >
                            <b>B</b>
                          </button>
                          <button
                            title="Link bullet"
                            onClick={() => {
                              const url = prompt(
                                "Enter an HTTPS link, or leave empty to remove the link",
                              );
                              if (url === null) return;
                              if (url && !/^https:\/\/[^\s]+$/.test(url))
                                return alert("Use a valid https:// address.");
                              bullets(
                                lines.map((v, a) =>
                                  a !== n
                                    ? v
                                    : v.replace(/ \[https:\/\/[^\s]+\]$/, "") +
                                      (url ? " [" + url + "]" : ""),
                                ),
                              );
                            }}
                          >
                            <I.FiLink />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          aria-label={"Bullet " + (n + 1)}
                          id={"field-" + i + "-3-" + n}
                          value={line}
                          onChange={(e) =>
                            bullets(
                              lines.map((v, a) =>
                                a === n ? e.target.value : v,
                              ),
                            )
                          }
                        />
                        <div className="line">
                          <span>{line.length} characters</span>
                          <Assistant
                            text={line}
                            apply={(result) =>
                              bullets(
                                lines.map((v, a) =>
                                  a === n ? result.replace(/\n/g, " ") : v,
                                ),
                              )
                            }
                          />
                          <div>
                            <button
                              disabled={!n}
                              onClick={() => bullets(move(lines, n, n - 1))}
                            >
                              ↑
                            </button>
                            <button
                              disabled={n === lines.length - 1}
                              onClick={() => bullets(move(lines, n, n + 1))}
                            >
                              ↓
                            </button>
                            <button
                              onClick={() =>
                                bullets(lines.filter((_, a) => a !== n))
                              }
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                    <button onClick={() => bullets([...lines, ""])}>
                      + Add bullet
                    </button>
                  </div>
                );
              return (
                <label key={l}>
                  {l}
                  <Input
                    id={"field-" + i + "-" + j}
                    value={row[j]}
                    onChange={(e) =>
                      update(
                        rows.map((r, a) =>
                          a === i
                            ? r.map((v, b) => (b === j ? e.target.value : v))
                            : r,
                        ),
                      )
                    }
                  />
                </label>
              );
            })}
          </div>
        ))}
        <button
          className="outline"
          onClick={() => update([...rows, ["", "", "", ""]])}
        >
          <I.FiPlus />
          Add entry
        </button>
      </>
    );
  }
  const ratio = Math.max(0.15, Math.min(1, (width - 40) / model.W) * zoom);
  function reorder(a, b) {
    change({ order: move(d.order, a, b) });
    toggle(b + 1);
  }
  function addSection() {
    const name = prompt(
      "Section name, e.g. Certifications or Languages",
    )?.trim();
    if (!name) return;
    const k = "custom-" + crypto.randomUUID();
    change({
      order: [...d.order, k],
      names: { ...d.names, [k]: name },
      [k]: [["", "", "", ""]],
    });
    tab(false);
    check(false);
    toggle(sections.length);
    requestAnimationFrame(() =>
      document.querySelector(".fields input")?.focus(),
    );
  }

  return (
    <>
      <nav>
        <Brand />
        <a href="/dashboard" title="My resumes" aria-label="My resumes">
          <I.FiFolder />
        </a>
        {edit ? (
          <input
            autoFocus
            aria-label="Resume title"
            value={d.title}
            onChange={(e) => change({ title: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
            onBlur={() => {
              rename(false);
              if (!d.title.trim()) change({ title: blank.title });
            }}
          />
        ) : (
          <button className="title" onClick={() => rename(true)}>
            {d.title}
            <I.FiEdit2 />
          </button>
        )}
        <span
          role="status"
          className={saved.includes("failed") ? "warning" : "saved"}
          title="Local drafts are lost if browser data is cleared. Download a JSON backup from the editor. Ctrl/⌘ S to save."
        >
          {saved}
        </span>
        <div className="actions">
          <Button
            label="Undo (Ctrl/⌘ Z)"
            icon={I.FiCornerUpLeft}
            disabled={!past.current.length}
            onClick={() => travel(past, future)}
          />
          <Button
            label="Redo (Ctrl/⌘ Shift Z)"
            icon={I.FiCornerUpRight}
            disabled={!future.current.length}
            onClick={() => travel(future, past)}
          />
          <button
            className="primary"
            onClick={exportPdf}
            title="Download PDF (Ctrl/⌘ P)"
          >
            <I.FiDownload />
            Download PDF
          </button>
        </div>
      </nav>
      <main className={full ? "full" : ""}>
        <aside>
          <div className="tabs">
            {["Content", "Design", "Review"].map((v, i) => (
              <button
                key={v}
                className={(review ? 2 : design ? 1 : 0) === i ? "active" : ""}
                onClick={() => {
                  tab(i === 1);
                  check(i === 2);
                }}
              >
                {i === 2 ? (
                  <I.FiCheckCircle />
                ) : i ? (
                  <I.FiSliders />
                ) : (
                  <I.FiFileText />
                )}
                {v}
              </button>
            ))}
          </div>
          {!review && !design && (
            <div className="steps" aria-label="Section progress">
              {sections.map((s, i) => (
                <button
                  key={s}
                  title={d.names[s] || s}
                  aria-label={"Go to " + (d.names[s] || s)}
                  aria-current={open === i ? "step" : undefined}
                  onClick={() => {
                    toggle(i);
                    requestAnimationFrame(() =>
                      document
                        .querySelector(".heading[aria-expanded=true]")
                        ?.scrollIntoView({ block: "start" }),
                    );
                  }}
                >
                  {filled(d, s) ? <I.FiCheck /> : i + 1}
                </button>
              ))}
            </div>
          )}
          <div className="scroll">
            {review ? (
              <Review d={d} count={model.pages.length} change={change} />
            ) : design ? (
              <div className="card settings">
                <h2>Template</h2>
                {themes
                  .map((t) => t.name)
                  .map((template) => (
                    <button
                      className={
                        template === d.template ? "outline active" : "outline"
                      }
                      key={template}
                      onClick={() => change({ template })}
                    >
                      {template}
                    </button>
                  ))}
                <label>
                  Paper size
                  <select
                    value={d.paper}
                    onChange={(e) => change({ paper: e.target.value })}
                  >
                    <option>A4</option>
                    <option>Letter</option>
                  </select>
                </label>
                <label>
                  Font
                  <select
                    value={d.font}
                    onChange={(e) => change({ font: e.target.value })}
                  >
                    {["Default", "Arial", "Inter", "Georgia"].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                {[
                  ["leading", "Line spacing", 1, 2, 0.05],
                  ["margin", "Margins", 24, 76, 1],
                  ["gap", "Section spacing", 8, 40, 1],
                ].map(([k, l, min, max, step]) => (
                  <label key={k}>
                    {l} · {d[k]}
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={d[k]}
                      onChange={(e) => change({ [k]: +e.target.value })}
                    />
                  </label>
                ))}
                <label>
                  Custom accent
                  <input
                    type="color"
                    value={d.color}
                    onChange={(e) => change({ color: e.target.value })}
                  />
                </label>
                <h2>Accent color</h2>
                {["#6845d9", "#147765", "#285aaf", "#ae4835", "#252939"].map(
                  (color) => (
                    <button
                      key={color}
                      aria-label={color}
                      style={{ background: color }}
                      className="color"
                      onClick={() => change({ color })}
                    >
                      {color === d.color && <I.FiCheck />}
                    </button>
                  ),
                )}
                <label>
                  Text size · {d.size}px
                  <input
                    type="range"
                    min="12"
                    max="19"
                    value={d.size}
                    onChange={(e) => change({ size: +e.target.value })}
                  />
                </label>
              </div>
            ) : (
              sections.map((s, i) => {
                const Icon = filled(d, s)
                  ? I.FiCheckCircle
                  : icons[i] || I.FiFolder;
                return (
                  <div
                    key={s}
                    className="card"
                    {...(i ? drag("section", i - 1, reorder) : {})}
                  >
                    <button
                      className="heading"
                      aria-expanded={open === i}
                      onClick={() => toggle(open === i ? -1 : i)}
                    >
                      <span>
                        <Icon />
                      </span>
                      {d.names[s] || s}
                      {open === i ? <I.FiChevronUp /> : <I.FiChevronDown />}
                    </button>
                    {open === i && (
                      <div className="fields">
                        {i > 0 && (
                          <div className="line">
                            <button
                              disabled={i === 1}
                              onClick={() => reorder(i - 1, i - 2)}
                            >
                              ↑
                            </button>
                            <button
                              disabled={i === sections.length - 1}
                              onClick={() => reorder(i - 1, i)}
                            >
                              ↓
                            </button>
                            <button
                              id="field-heading"
                              onClick={() => {
                                const name = prompt(
                                  "Rename section",
                                  d.names[s] || s,
                                )?.trim();
                                if (name)
                                  change({ names: { ...d.names, [s]: name } });
                              }}
                            >
                              Rename
                            </button>
                            <button
                              onClick={() => {
                                change({
                                  order: d.order.filter((k) => k !== s),
                                });
                                toggle(-1);
                              }}
                            >
                              Hide
                            </button>
                          </div>
                        )}
                        {form(s)}
                        {i < sections.length - 1 && (
                          <button
                            className="next"
                            onClick={() => {
                              toggle(i + 1);
                              requestAnimationFrame(() =>
                                document
                                  .querySelector(".heading[aria-expanded=true]")
                                  ?.scrollIntoView({ block: "start" }),
                              );
                            }}
                          >
                            Next · {d.names[sections[i + 1]] || sections[i + 1]}{" "}
                            <I.FiArrowRight />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div className="line">
              <button onClick={addSection}>+ Add section</button>
              <button
                onClick={() => {
                  if (confirm("Replace this resume with the example?"))
                    change(sample);
                }}
              >
                Load example
              </button>
            </div>
            {Object.keys(d)
              .filter(
                (k) =>
                  Array.isArray(d[k]) && k !== "order" && !d.order.includes(k),
              )
              .concat(
                !d.order.includes("Skills") ? ["Skills"] : [],
                !d.order.includes("Professional summary")
                  ? ["Professional summary"]
                  : [],
              )
              .map((k) => (
                <button
                  key={k}
                  onClick={() => change({ order: [...d.order, k] })}
                >
                  Restore {d.names[k] || k}
                </button>
              ))}
            <div className="line backups">
              <button onClick={() => backup(d)}>JSON backup</button>
              <button
                onClick={() => import("./documents").then((m) => m.word(d))}
              >
                Word (.docx)
              </button>
              <a href="/dashboard">My resumes</a>
            </div>
          </div>
        </aside>
        <div className="preview" ref={canvas}>
          <div className="toolbar">
            <button
              onClick={() => {
                expand(false);
                tab(true);
                check(false);
              }}
            >
              <I.FiLayout />
              {d.template}
              <I.FiChevronDown />
            </button>
            <div>
              <Button
                label="Zoom out"
                icon={I.FiMinus}
                disabled={zoom <= 0.6}
                onClick={() => scale(zoom - 0.1)}
              />
              <button title="Fit page width" onClick={() => scale(1)}>
                {Math.round(ratio * 100)}%
              </button>
              <Button
                label="Zoom in"
                icon={I.FiPlus}
                disabled={zoom >= 1.7}
                onClick={() => scale(zoom + 0.1)}
              />
            </div>
            <Button
              label={full ? "Exit preview" : "Expand preview"}
              icon={full ? I.FiMinimize : I.FiMaximize}
              onClick={() => expand(!full)}
            />
          </div>
          <Pages model={model} d={d} ratio={ratio} jump={jump} />
        </div>
      </main>
      <div className="mobile">
        <button className={!full ? "active" : ""} onClick={() => expand(false)}>
          Edit
        </button>
        <button className={full ? "active" : ""} onClick={() => expand(true)}>
          Preview
        </button>
      </div>
      <style>{"@page{size:" + d.paper + ";margin:0}"}</style>
    </>
  );
}
function Router() {
  const [, path, kind, id] = location.pathname.split("/");
  if (path === "dashboard") return <Dashboard Paper={Paper} />;
  if (path === "profile") return <Profile logo={<Brand />} />;
  if (path === "login") return <Login />;
  if (path === "privacy")
    return (
      <div className="workspace">
        <Brand />
        <h1>Privacy</h1>
        <p>
          Guest drafts and photos stay in this browser. Clearing site data
          removes them. Export a JSON backup from your editor before changing
          devices.
        </p>
        <p>
          Signing in uses Supabase Auth. Copying a draft to the cloud stores its
          contents and photo in your private account. Cloud edits sync
          automatically. Local and cloud copies can be deleted separately from
          My resumes.
        </p>
        <p>
          Imports, document exports and the keyword checklist run on your
          device.
        </p>
        <a href="/dashboard">My resumes →</a>
      </div>
    );
  if (path === "builder") {
    if (kind === "cloud" && id) return <CloudEditor App={App} id={id} />;
    const row = kind ? list().find((r) => r.id === kind) : active();
    if (kind && !row)
      return <a href="/dashboard">Draft unavailable. Return to My resumes.</a>;
    return <App row={row} />;
  }
  return <Site Paper={Paper} />;
}
try {
  migrate();
} catch (e) {
  console.warn("Legacy draft could not be imported");
}
createRoot(document.getElementById("root")).render(<Router />);
