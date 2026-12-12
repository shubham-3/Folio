export const sample = {
  title: "Product Designer Resume",
  first: "Olivia",
  last: "Bennett",
  role: "Product Designer",
  photo: "/avatar.svg",
  email: "olivia@example.com",
  phone: "+1 (415) 555-0142",
  location: "San Francisco, CA",
  website: "oliviabennett.design",
  summary:
    "Product designer with 6+ years of experience turning complex problems into intuitive digital experiences. I bring research, visual design, and systems thinking together to build products people love.",
  Experience: [
    [
      "Senior Product Designer",
      "Linear",
      "2023 – Present",
      "Led the redesign of the project planning experience, increasing weekly engagement by 28%.\nPartnered with engineering to build a design system used across 4 product teams.",
    ],
    [
      "Product Designer",
      "Figma",
      "2020 – 2023",
      "Designed collaborative onboarding flows that improved team activation by 22%.\nRan usability studies with 40+ designers to simplify file sharing and permissions.",
    ],
  ],
  Education: [
    [
      "BFA in Interaction Design",
      "California College of the Arts",
      "2016 – 2020",
      "",
    ],
  ],
  Projects: [],
  Awards: [],
  skills:
    "Product design, User research, Prototyping, Design systems, Figma, Framer",
  color: "#6845d9",
  template: "Modern",
  size: 15,
};
export const blank = Object.fromEntries(
  Object.entries(sample).map(([k, v]) => [
    k,
    Array.isArray(v)
      ? []
      : ["color", "template", "size"].includes(k)
        ? v
        : k === "title"
          ? "Untitled resume"
          : "",
  ]),
);
export const key = "folio.v1";
export function readDraft() {
  const current = localStorage.getItem(key);
  if (current !== null) return current;
  // Earlier releases prefixed the draft key with the author's name.
  const legacy = Object.keys(localStorage).find((k) => k.endsWith("." + key));
  if (!legacy) return null;
  const raw = localStorage.getItem(legacy);
  const draft = JSON.parse(raw);
  if (!draft?.template || !Array.isArray(draft.Experience)) return null;
  try {
    localStorage.setItem(key, raw);
    localStorage.removeItem(legacy);
  } catch {
    // Keep the original available when storage is full.
  }
  return raw;
}
export function initial() {
  try {
    const saved = readDraft();
    if (saved) return { ...blank, ...JSON.parse(saved) };
    const old = JSON.parse(localStorage.getItem("userData"));
    const p = old?.personalData;
    if (p) {
      const [first, ...last] = String(p.name || "").split(" ");
      const rows = (k) =>
        Object.entries(old[k + "Data"]?.[k + "Titles"] || {}).map(([id, v]) => [
          v,
          "",
          "",
          old[k + "Data"][k + "Desc"]?.[id.replace("Title", "Description")] ||
            "",
        ]);
      return {
        ...blank,
        first,
        last: last.join(" "),
        role: p.profile,
        email: p.email,
        phone: p.phone,
        location: p.address,
        summary: p.summary,
        skills: p.skill,
        photo: p.profileImage?.startsWith("data:image/") ? p.profileImage : "",
        Experience: rows("work"),
        Education: rows("education"),
        Projects: rows("project"),
        Awards: old.awardData?.awards
          ? [[old.awardData.awards, "", "", ""]]
          : [],
      };
    }
  } catch {}
  return sample;
}
