import React, { useState } from "react";
import { Assistant } from "./Assistant";
import { filled } from "./pages";
export const emailOK = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const phoneOK = (s) =>
  /^[+()\d .-]+$/.test(s) && /^\d{7,15}$/.test(s.replace(/\D/g, ""));
export function Review({ d, count, change }) {
  const [job, update] = useState("");
  const bullets = d.Experience.flatMap((row) => row[3].split("\n")).filter(
    Boolean,
  );
  const checks = [
    [
      emailOK(d.email) && phoneOK(d.phone),
      "Include a valid email and phone number",
    ],
    [d.first && d.role, "Add your name and target role"],
    ...["Experience", "Education", "Skills"].map((k) => [
      d.order.includes(k) && filled(d, k),
      "Include " + k.toLowerCase(),
    ]),
    [bullets.some((x) => /\d/.test(x)), "Quantify at least one achievement"],
    [
      bullets.length && bullets.every((x) => x.length <= 180),
      "Keep experience bullets under 180 characters",
    ],
    [count <= 2, "Keep the resume within two pages"],
  ];
  const body = [
    d.role,
    d.summary,
    d.skills,
    ...d.order.flatMap((k) => (Array.isArray(d[k]) ? d[k].flat() : [])),
  ]
    .join(" ")
    .toLowerCase();
  const missing = [
    ...new Set(job.toLowerCase().match(/[a-z][a-z+#.-]{3,}/g) || []),
  ].filter(
    (x) =>
      !body.includes(x) &&
      ![
        "that",
        "with",
        "this",
        "from",
        "will",
        "your",
        "have",
        "what",
        "about",
        "work",
        "team",
        "into",
        "their",
        "they",
        "you",
        "years",
        "looking",
        "ability",
      ].includes(x),
  );
  return (
    <div className="panel">
      <h2>
        Resume checklist · {checks.filter((c) => c[0]).length}/{checks.length}
      </h2>
      <p>Writing guidance only. Hiring systems use different criteria.</p>
      {checks.map(([pass, label]) => (
        <p key={label} style={{ color: pass ? "#166650" : "#874218" }}>
          {pass ? "✓" : "○"} {label}
        </p>
      ))}
      <label>
        Compare a job description
        <textarea
          rows="7"
          placeholder="Paste the job posting here"
          value={job}
          onChange={(e) => update(e.target.value)}
        />
      </label>
      <Assistant
        summary
        text={body}
        job={job}
        apply={(summary) =>
          change({
            summary,
            order: d.order.includes("Professional summary")
              ? d.order
              : ["Professional summary", ...d.order],
          })
        }
      />
      {job && (
        <p>
          Terms to review ·{" "}
          {missing.slice(0, 30).join(", ") || "No missing terms found"}
        </p>
      )}
    </div>
  );
}
