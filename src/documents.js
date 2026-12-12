import { blank } from "./data";
import { parse, download } from "./library";
export function fromText(text) {
  const lines = text
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) throw Error("No text found");
  const [first, ...last] = lines.shift().split(/\s+/);
  const email = text.match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0] || "";
  const phone = text.match(/\+?\d[\d ().-]{7,}\d/)?.[0] || "";
  const out = {
    ...blank,
    first,
    last: last.join(" "),
    title: first + " resume",
    email,
    phone,
  };
  let section = "summary";
  for (let line of lines) {
    const heading = {
      experience: "Experience",
      "work experience": "Experience",
      education: "Education",
      skills: "skills",
      projects: "Projects",
      awards: "Awards",
      summary: "summary",
      about: "summary",
      "professional summary": "summary",
    }[line.toLowerCase().replace(/:$/, "")];
    if (typeof heading === "string") {
      section = heading;
      continue;
    }
    if (line === email || line === phone) continue;
    if (section === "skills" || section === "summary")
      out[section] +=
        (out[section] ? (section === "skills" ? ", " : "\n") : "") + line;
    else if (!out[section].length) out[section] = [[line, "", "", ""]];
    else out[section][0][3] += line + "\n";
  }
  return parse(out);
}
export async function extract(file) {
  const arrayBuffer = await file.arrayBuffer();
  if (/\.docx$/i.test(file.name))
    return fromText(
      (
        await (
          await import("mammoth/mammoth.browser")
        ).extractRawText({ arrayBuffer })
      ).value,
    );
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const doc = await pdf.getDocument({
    data: arrayBuffer,
    isEvalSupported: false,
  }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    for (const item of (await page.getTextContent()).items)
      text += (item.str || "") + (item.hasEOL ? "\n" : " ");
    text += "\n";
  }
  return fromText(text);
}
export async function word(d) {
  const {
    Document,
    Packer,
    Paragraph,
    HeadingLevel,
    TextRun,
    ExternalHyperlink,
  } = await import("docx");
  const p = (text, heading) => new Paragraph({ text, heading });
  const children = [
    p(d.first + " " + d.last, HeadingLevel.TITLE),
    p(d.role),
    p([d.email, d.phone, d.location, d.website].filter(Boolean).join(" | ")),
  ];
  for (const k of d.order) {
    const data =
      k === "Skills"
        ? d.skills
        : k === "Professional summary"
          ? d.summary
          : d[k].filter((row) => row.some(Boolean));
    if (!data.length) continue;
    children.push(p(d.names[k] || k, HeadingLevel.HEADING_2));
    if (typeof data === "string")
      children.push(...data.split("\n").map((l) => p(l)));
    else
      for (const [title, org, date, desc] of data) {
        children.push(p([title, org, date].filter(Boolean).join(" · ")));
        for (const text of desc.split("\n").filter(Boolean)) {
          const link = text.match(/ \[(https:\/\/[^\s]+)\]$/)?.[1];
          const raw = link ? text.slice(0, -link.length - 3) : text;
          const bold = raw.startsWith("**") && raw.endsWith("**");
          const run = new TextRun({
            text: bold ? raw.slice(2, -2) : raw,
            bold,
            style: link ? "Hyperlink" : undefined,
          });
          children.push(
            new Paragraph({
              children: [
                link ? new ExternalHyperlink({ link, children: [run] }) : run,
              ],
              bullet: { level: 0 },
            }),
          );
        }
      }
  }
  download(
    await Packer.toBlob(new Document({ sections: [{ children }] })),
    d.title + ".docx",
  );
}
