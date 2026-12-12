import { AccountLink } from "./Account";
import React, { useState, useRef, useEffect } from "react";
import * as I from "react-icons/fi";
import { active } from "./library";
import { sample } from "./data";
import "./site.css";
import "@fontsource-variable/manrope/index.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./home.css";

export const themes = [
  {
    name: "Modern",
    color: "#6845d9",
    type: "Creative",
    description: "A soft header and a bright accent.",
  },
  {
    name: "Classic",
    color: "#244e55",
    type: "Professional",
    description: "Centered headings and traditional serif type.",
  },
  {
    name: "Studio",
    color: "#194582",
    type: "Creative",
    description: "A bold banner with high contrast.",
  },
  {
    name: "Minimal",
    color: "#252939",
    type: "Simple",
    description: "Clean type with plenty of white space.",
  },
  {
    name: "Editorial",
    color: "#a54634",
    type: "Professional",
    description: "A strong nameplate and subtle rules.",
  },
  {
    name: "Outline",
    color: "#11735d",
    type: "Simple",
    description: "Fine lines and compact headings.",
  },
];
export function Brand() {
  return (
    <a href="/" className="brand">
      <img src="/mark.svg" alt="" />
      Folio
    </a>
  );
}
export function Sheet({ Paper, theme, resume }) {
  const ref = useRef(),
    [ratio, set] = useState(0.45);
  useEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      set(e.contentRect.width / 794),
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="sheet" ref={ref} aria-hidden="true">
      <div
        style={{
          width: 794,
          transform: "scale(" + ratio + ")",
          transformOrigin: "top left",
        }}
      >
        <Paper
          d={{
            ...(resume || sample),
            template: theme.name,
            color: theme.color,
            photo: resume
              ? resume.photo
              : ["Modern", "Studio"].includes(theme.name)
                ? sample.photo
                : "",
          }}
        />
      </div>
    </div>
  );
}
function Hero({ Paper }) {
  const [slide, setSlide] = useState(0),
    [hover, setHover] = useState(false);
  useEffect(() => {
    if (!hover || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = setInterval(
      () => setSlide((n) => (n + 1) % themes.length),
      2200,
    );
    return () => clearInterval(timer);
  }, [hover]);
  const [color, pick] = useState(sample.color);
  return (
    <div className="wash">
      <Landscape />
      <div className="wrap hero">
        <div className="pitch">
          <h1>
            Your next role
            <br />
            <em>starts here.</em>
          </h1>
          <p>
            Pick a template, personalize your resume, and download a polished
            PDF in minutes.
          </p>
          <div className="buttons">
            <a
              className="cta"
              href={
                active()
                  ? "/builder"
                  : "/builder?template=" +
                    themes[slide].name +
                    "&accent=" +
                    encodeURIComponent(color)
              }
            >
              Build my resume <I.FiArrowRight />
            </a>
            <a className="secondary" href="/templates">
              <I.FiGrid />
              Browse templates
            </a>
          </div>
          <div className="perks">
            {["No sign-up", "Free PDF export", "No watermark"].map((label) => (
              <span key={label}>
                <I.FiCheck />
                {label}
              </span>
            ))}
          </div>
        </div>
        <div className="art">
          <div className="sun" />
          <div className="behind" />
          <div className="flight" aria-hidden="true">
            <svg viewBox="0 0 240 160" fill="none">
              <path
                className="trail"
                d="M4 150C101 161 138 83 89 87C41 92 94 167 178 57"
                stroke="#6558cd"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="5 7"
              />
              <g className="airplane">
                <path d="M134 34L231 6L193 93L178 57Z" fill="#6251ed" />
                <path d="M178 57L231 6L162 49L162 78Z" fill="#ac9bff" />
                <path d="M162 78L178 57L181 65Z" fill="#353092" />
              </g>
            </svg>
          </div>
          <div
            className="tilt"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
          >
            <div key={slide} className="swap">
              <Sheet Paper={Paper} theme={{ ...themes[slide], color }} />
            </div>
          </div>
          <div className="float switcher">
            <button
              aria-label="Previous template"
              onClick={() =>
                setSlide((i) => (i + themes.length - 1) % themes.length)
              }
            >
              <I.FiChevronLeft />
            </button>
            <span>{themes[slide].name}</span>
            <button
              aria-label="Next template"
              onClick={() => setSlide((i) => (i + 1) % themes.length)}
            >
              <I.FiChevronRight />
            </button>
          </div>
          <div className="float pdf">
            <span>
              <I.FiCheck />
            </span>
            PDF ready
          </div>
          <div className="float palette">
            {[sample.color, "#295ec5", "#147765", "#c8513d", "#222940"].map(
              (c, i) => (
                <button
                  key={c}
                  aria-label={
                    "Preview in " +
                    ["purple", "blue", "green", "coral", "navy"][i]
                  }
                  aria-pressed={color === c}
                  style={{ background: c }}
                  onClick={() => pick(c)}
                >
                  {color === c && <I.FiCheck />}
                </button>
              ),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
function Landscape() {
  return (
    <svg
      className="hills"
      aria-hidden="true"
      viewBox="0 0 1600 350"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="ridge">
          <stop stopColor="#ede8ff" />
          <stop offset=".65" stopColor="#c1baff" />
          <stop offset="1" stopColor="#a4a2f7" />
        </linearGradient>
        <linearGradient id="valley">
          <stop stopColor="#dfd9ff" />
          <stop offset=".6" stopColor="#a197f6" />
          <stop offset="1" stopColor="#7668e6" />
        </linearGradient>
      </defs>
      <path
        fill="url(#ridge)"
        d="M0 285 Q145 342 360 321T800 249 Q940 185 1140 219C1350 251 1450 85 1600 93V350H0Z"
      />
      <path
        fill="url(#valley)"
        d="M0 319Q238 367 520 329C729 301 848 217 1000 252S1300 328 1600 157V350H0Z"
      />
      <path fill="#6354d6" d="M940 350Q1080 259 1240 290T1600 232V350Z" />
      <path fill="#473ca8" d="M1200 350C1375 308 1440 350 1600 281V350Z" />
    </svg>
  );
}
export function Site({ Paper }) {
  const gallery = window.location.pathname.startsWith("/templates");
  const [filter, select] = useState("All"),
    [preview, show] = useState(null),
    dialog = useRef();
  const [mine, personal] = useState(false),
    draft = active();
  useEffect(() => {
    document.title =
      (gallery ? "Resume templates" : "Free resume builder") + " | Folio";
  }, [gallery]);
  const builderLink = (t) => "/builder?template=" + t.name;
  return (
    <div className={gallery ? "site" : "site home"}>
      <div className="wrap top">
        <Brand />
        <div className="links">
          <a className={!gallery ? "current" : ""} href="/">
            Home
          </a>
          <a className={gallery ? "current" : ""} href="/templates">
            Templates
          </a>
          <a href="/dashboard">My resumes</a>
        </div>
        <div className="accountActions">
          <AccountLink />
          <a className="cta" href="/builder">
            {draft ? "Continue editing" : "Open builder"}
            <I.FiArrowUpRight />
          </a>
        </div>
      </div>
      {!gallery && <Hero Paper={Paper} />}
      <div className={"wrap showcase " + (gallery ? "gallery" : "")}>
        {gallery ? (
          <>
            <h1>Resume templates</h1>
            <p>
              Preview a layout, then personalize it in the builder. Your saved
              details carry over.
            </p>
            {draft && (
              <button
                className="outline"
                aria-pressed={mine}
                onClick={() => personal(!mine)}
              >
                {mine ? "Show example data" : "Preview with my details"}
              </button>
            )}
            <div className="filters">
              {["All", "Professional", "Creative", "Simple"].map((f) => (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => select(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="line">
            <h2>Resume templates</h2>
            <a href="/templates">
              View all templates <I.FiArrowRight />
            </a>
          </div>
        )}
        <div className="tiles">
          {themes
            .slice(0, gallery ? 6 : 3)
            .filter((t) => filter === "All" || t.type === filter)
            .map((t) => (
              <div key={t.name}>
                <button
                  className="thumb"
                  style={{ "--accent": t.color }}
                  aria-label={"Preview " + t.name}
                  onClick={() => {
                    show(t);
                    dialog.current.showModal();
                  }}
                >
                  <Sheet
                    Paper={Paper}
                    theme={t}
                    resume={mine ? draft?.d : null}
                  />
                  <span className="previewLabel">
                    <I.FiEye />
                    Preview
                  </span>
                </button>
                <div className="line">
                  <h3>
                    {t.name} <small>{t.type}</small>
                  </h3>
                  <a href={builderLink(t)}>
                    Use template <I.FiArrowRight />
                  </a>
                </div>
                <p>{t.description}</p>
              </div>
            ))}
        </div>
      </div>
      {!gallery && (
        <div id="how">
          <div className="wrap">
            <h2>How it works</h2>
            <div className="tiles">
              {[
                [
                  I.FiLayout,
                  "Choose a template",
                  "Preview the layouts and select a style that suits your field.",
                ],
                [
                  I.FiEdit,
                  "Add your details",
                  "Replace the example text and watch the preview update as you type.",
                ],
                [
                  I.FiDownload,
                  "Save your PDF",
                  "Select Download PDF to save a copy directly to your device.",
                ],
              ].map(([Icon, title, text]) => (
                <div key={title}>
                  <Icon />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <footer className="wrap line">
        <Brand />
        <a href="/templates">Templates</a>
        <a href="/dashboard">My resumes</a>
        <a href="/privacy">Privacy</a>
        <AccountLink />
      </footer>
      <dialog ref={dialog} aria-label="Template preview">
        {preview && (
          <>
            <div className="line">
              <h2>{preview.name}</h2>
              <button aria-label="Close" onClick={() => dialog.current.close()}>
                <I.FiX />
              </button>
            </div>
            <Sheet
              Paper={Paper}
              theme={preview}
              resume={mine ? draft?.d : null}
            />
            <a className="cta" href={builderLink(preview)}>
              Use template <I.FiArrowRight />
            </a>
          </>
        )}
      </dialog>
    </div>
  );
}
