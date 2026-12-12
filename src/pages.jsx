import React from "react";
export const summary = "Professional summary";
export function content(d, k) {
  return k === summary ? d.summary : k === "Skills" ? d.skills : d[k];
}
export function filled(d, k) {
  if (k === "Personal details") return !!(d.first && d.role && d.email);
  const value = content(d, k);
  return typeof value === "string"
    ? !!value.trim()
    : value.some((r) => r.some((x) => x.trim()));
}
const measure = document.createElement("canvas").getContext("2d");
function readable(color) {
  const rgb = color
    .slice(1)
    .match(/../g)
    .map((c) => parseInt(c, 16));
  while (
    rgb.reduce(
      (s, x, i) =>
        s +
        [0.2126, 0.7152, 0.0722][i] * Math.pow((x / 255 + 0.055) / 1.055, 2.4),
      0,
    ) > 0.145
  )
    rgb.forEach((v, i) => (rgb[i] = Math.floor(v * 0.94)));
  return "#" + rgb.map((x) => x.toString(16).padStart(2, "0")).join("");
}
export function layout(d) {
  const W = d.paper === "Letter" ? 816 : 794,
    H = d.paper === "Letter" ? 1056 : 1123;
  const margin = d.margin,
    w = W - 2 * margin,
    ink = readable(d.color),
    classic = d.template === "Classic",
    studio = d.template === "Studio",
    modern = d.template === "Modern";
  const pages = [[]];
  let y = margin,
    page = pages[0],
    group = "Personal details";
  const put = (item) => page.push(item);
  function space(height) {
    if (y + height > H - margin) {
      page = [];
      pages.push(page);
      y = margin;
    }
  }
  function rule(color) {
    put({ kind: "box", x: margin, y, width: w, height: 1, color });
  }
  function text(value, field, options = {}) {
    if (!value?.trim()) return;
    const {
      size = d.size,
      bold = false,
      color = "#343849",
      indent = 0,
      width = w - indent,
      align = "left",
      move = true,
      link,
    } = options;
    const font =
      d.font === "Default"
        ? classic || (d.template === "Editorial" && field === "first")
          ? "Georgia"
          : "Arial"
        : d.font;
    measure.font = (bold ? "bold " : "") + size + "px " + font;
    const lineHeight = size * (size > 22 ? 1.17 : d.leading);
    for (const paragraph of value.split("\n")) {
      let line = "";
      function flush() {
        space(lineHeight);
        const length = measure.measureText(line).width;
        const x =
          margin +
          indent +
          (align === "right"
            ? width - length
            : align === "center"
              ? (width - length) / 2
              : 0);
        put({
          x,
          y,
          text: line,
          link,
          size,
          bold,
          font,
          color,
          group,
          field,
          lineHeight,
          length,
        });
        if (move) y += lineHeight;
        line = "";
      }
      for (const token of paragraph.split(/\s+/)) {
        const next = line ? line + " " + token : token;
        if (measure.measureText(next).width <= width) {
          line = next;
          continue;
        }
        if (line) flush();
        for (const char of token) {
          if (measure.measureText(line + char).width > width) flush();
          line += char;
        }
      }
      flush();
    }
  }
  const photo = d.photo ? 98 : 0;
  const top = y;
  const header = {
    align: classic ? "center" : "left",
    width: w - (photo ? photo + 16 : 0),
    color: studio ? "#ffffff" : "#1e2035",
  };
  if (d.template === "Editorial") {
    rule(ink);
    y += 12;
  }
  text([d.first, d.last].filter(Boolean).join(" "), "first", {
    ...header,
    size: d.size * 2.65,
    bold: true,
  });
  text(d.role, "role", {
    ...header,
    size: d.size * 1.37,
    color: studio ? "#ffffff" : ink,
  });
  if (photo) {
    put({
      kind: "photo",
      x: W - margin - photo,
      y: top,
      width: photo,
      height: photo,
      field: "photo",
      group,
    });
    y = Math.max(y, top + photo);
  }
  if (y > top) {
    y += 18;
    if (modern || studio)
      pages[0].unshift({
        kind: "box",
        x: 0,
        y: 0,
        width: W,
        height: y,
        color: studio ? ink : ink + "19",
      });
    if (d.template === "Outline") rule(ink);
    y += 12;
  }
  const fields = ["email", "phone", "location", "website"].filter((k) => d[k]);
  let indent = 0;
  for (const k of fields) {
    const size = d.size * 0.85;
    measure.font = size + "px Arial";
    const length = measure.measureText(d[k]).width * 1.12;
    if (indent + length > w) {
      y += size * d.leading;
      indent = 0;
    }
    text(d[k], k, { size, indent, move: length > w });
    indent += length + 11;
  }
  if (fields.length) {
    y += d.size * d.leading + 7;
    rule("#dedee8");
  }
  for (const k of d.order) {
    if (!filled(d, k)) continue;
    group = k;
    space(d.gap + d.size * d.leading * 3);
    y += d.gap;
    text((d.names[k] || k).toUpperCase(), "heading", {
      size: d.size * 1.03,
      color: ink,
      bold: true,
    });
    if (d.template === "Outline") rule(ink);
    y += 7;
    const body = content(d, k);
    if (typeof body === "string")
      text(body, k === "Skills" ? "skills" : "summary");
    else
      body.forEach(([title, org, date, desc], i) => {
        if (![title, org, date, desc].some(Boolean)) return;
        if (i) y += 13;
        space(3 * d.size * d.leading);
        const f = (j) => i + "-" + j;
        const short = date.length < 22;
        if (short && title)
          text(date, f(2), { align: "right", size: d.size * 0.9, move: false });
        text(title, f(0), {
          size: d.size * 1.12,
          bold: true,
          width: short && date ? w * 0.61 : w,
        });
        if (!short || !title) text(date, f(2), { size: d.size * 0.9 });
        text(org, f(1), { color: ink, bold: true });
        desc.split("\n").forEach((line, n) => {
          const link = line.match(/ \[(https:\/\/[^\s]+)\]$/)?.[1];
          const val = link ? line.slice(0, -link.length - 3) : line;
          const bold = val.startsWith("**") && val.endsWith("**");
          const label = bold ? val.slice(2, -2) : val;
          if (label.trim())
            text("•  " + label.trim(), f(3) + "-" + n, {
              indent: 6,
              bold,
              link,
              color: link ? ink : undefined,
            });
        });
      });
  }
  return { W, H, pages };
}
export function Pages({ model, d, jump, ratio }) {
  const Hit = jump ? "button" : "span";
  return model.pages.map((page, i) => (
    <React.Fragment key={i}>
      <div
        className="paper"
        style={{
          position: "relative",
          width: model.W,
          height: model.H,
          zoom: ratio,
        }}
      >
        {page.map((r, j) => {
          const style = {
            position: "absolute",
            left: r.x,
            top: r.y,
            width: r.width,
            height: r.height,
          };
          if (r.kind === "box")
            return <div key={j} style={{ ...style, background: r.color }} />;
          if (r.kind === "photo")
            return (
              <Hit
                tabIndex={jump ? 0 : -1}
                key={j}
                style={style}
                className="editLine"
                onClick={() => jump?.(r.group, r.field)}
              >
                <img
                  width={r.width}
                  height={r.height}
                  style={{ borderRadius: "50%" }}
                  src={d.photo}
                  alt="Change photo"
                />
              </Hit>
            );
          return (
            <Hit
              tabIndex={jump ? 0 : -1}
              key={j}
              className="editLine"
              style={{
                ...style,
                color: r.color,
                textDecoration: r.link ? "underline" : "none",
                fontSize: r.size,
                fontFamily: r.font,
                fontWeight: r.bold ? 700 : 400,
                lineHeight: r.lineHeight + "px",
              }}
              onClick={() => jump?.(r.group, r.field)}
            >
              {r.text}
            </Hit>
          );
        })}
      </div>
      <div className="pageCount">
        {d.paper} · Page {i + 1} of {model.pages.length}
      </div>
    </React.Fragment>
  ));
}
export async function pdf(model, d) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    unit: "px",
    hotfixes: ["px_scaling"],
    format: [model.W, model.H],
  });
  let avatar;
  if (d.photo) {
    const img = new Image();
    img.src = d.photo;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = c.height = 300;
    const ctx = c.getContext("2d");
    ctx.beginPath();
    ctx.arc(150, 150, 150, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, 0, 0, 300, 300);
    avatar = c.toDataURL();
  }
  model.pages.forEach((page, i) => {
    if (i) doc.addPage();
    for (const r of page) {
      if (r.kind === "box") {
        let color = r.color;
        if (color.length === 9)
          color =
            "#" +
            color
              .slice(1, 7)
              .match(/../g)
              .map((x) =>
                Math.round(parseInt(x, 16) * 0.1 + 229.5).toString(16),
              )
              .join("");
        doc.setFillColor(color).rect(r.x, r.y, r.width, r.height, "F");
      } else if (r.kind === "photo")
        doc.addImage(avatar, "PNG", r.x, r.y, r.width, r.height);
      else if (r.text) {
        if (/[^\u0020-\u00ff\u2010-\u2027\u20ac]/.test(r.text))
          throw Error("Use Print to preserve all characters in this resume.");
        doc
          .setFont(
            r.font === "Georgia" ? "times" : "helvetica",
            r.bold ? "bold" : "normal",
          )
          .setFontSize(r.size * 0.75)
          .setTextColor(r.color);
        if (r.link) doc.link(r.x, r.y, r.length, r.lineHeight, { url: r.link });
        doc.text(r.text, r.x, r.y + r.lineHeight / 2 + r.size * 0.35, {
          horizontalScale: r.length / doc.getTextWidth(r.text),
        });
      }
    }
  });
  doc.save(d.title + ".pdf");
}
