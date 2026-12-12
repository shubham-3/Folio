import { z } from "zod";
import { initial, blank, readDraft, key } from "./data";
export const defaults = [
  "Professional summary",
  "Experience",
  "Education",
  "Skills",
  "Projects",
  "Awards",
];
const group = z
  .string()
  .regex(
    /^(Professional summary|Experience|Education|Skills|Projects|Awards|custom-[a-f0-9-]+)$/,
  );
const rows = z.array(z.tuple([z.string(), z.string(), z.string(), z.string()]));
const schema = z
  .object({
    title: z.string(),
    first: z.string(),
    last: z.string(),
    role: z.string(),
    email: z.string(),
    phone: z.string(),
    website: z.string(),
    location: z.string(),
    summary: z.string(),
    skills: z.string(),
    photo: z
      .string()
      .regex(
        /^(?:|\/avatar\.svg|data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+)$/,
      ),
    template: z.enum([
      "Modern",
      "Studio",
      "Classic",
      "Minimal",
      "Editorial",
      "Outline",
    ]),
    color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
    size: z.number().min(12).max(19),
    Experience: rows,
    Education: rows,
    Projects: rows,
    Awards: rows,
    order: z.array(group).default(defaults),
    names: z.record(group, z.string()).default({}),
    font: z.enum(["Default", "Arial", "Georgia", "Inter"]).default("Default"),
    margin: z.number().min(24).max(76).default(48),
    leading: z.number().min(1).max(2).default(1.5),
    gap: z.number().min(8).max(40).default(24),
    paper: z.enum(["A4", "Letter"]).default("A4"),
  })
  .catchall(rows);
export type Resume = z.infer<typeof schema>;
export function parse(data: unknown) {
  const d = schema.parse(data);
  if (
    new Set(d.order).size !== d.order.length ||
    d.order.some((k) => k.startsWith("custom-") && !Array.isArray(d[k]))
  )
    throw Error("Invalid sections");
  return d;
}
const prefix = "folio.resume.";
export const current = () => localStorage.getItem("folio.active");
export function save(id: string, d: Resume) {
  localStorage.setItem(
    prefix + id,
    JSON.stringify({ id, d, updated: Date.now() }),
  );
  localStorage.setItem("folio.active", id);
}
export function migrate() {
  if (
    !current() &&
    !list().length &&
    (readDraft() || localStorage.getItem("userData"))
  ) {
    const id = crypto.randomUUID();
    save(id, parse({ ...blank, ...JSON.parse(JSON.stringify(initial())) }));
    localStorage.removeItem(key);
  }
}
export function list(): { id: string; d: Resume; updated: number }[] {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .flatMap((k) => {
      try {
        const row = JSON.parse(localStorage.getItem(k)!);
        return [{ ...row, d: parse(row.d) }];
      } catch {
        return [];
      }
    })
    .sort((a, b) => b.updated - a.updated);
}
export function active() {
  return list().find((r) => r.id === current()) || list()[0];
}
export function remove(id: string) {
  localStorage.removeItem(prefix + id);
  localStorage.setItem("folio.active", list()[0]?.id || "none");
}
export function download(data: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export function backup(d: Resume) {
  download(
    new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
    d.title + ".json",
  );
}
