// Avra Rør – nettside: statiske HTML-sider + liten Express-server som sender
// «Gratis befaring»-skjemaet på e-post via egen Google Workspace-konto (SMTP).
import express from "express";
import nodemailer from "nodemailer";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.join(__dirname, "site");
const PORT = process.env.PORT || 3000;

const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_USER = process.env.SMTP_USER; // firmaets e-postkonto
const SMTP_PASS = process.env.SMTP_PASS; // app-passord fra Google-kontoen
const CONTACT_TO = (process.env.CONTACT_TO || process.env.SMTP_USER || "").split(",").map((s) => s.trim()).filter(Boolean);
const SITE_NAME = process.env.SITE_NAME || "avraror.no";

const mailer = SMTP_USER && SMTP_PASS
  ? nodemailer.createTransport({ host: SMTP_HOST, port: SMTP_PORT, secure: SMTP_PORT === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } })
  : null;

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "50kb" }));

// Grunnleggende sikkerhetshoder
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

// Gamle adresser fra WordPress-siden -> nye sider (beholder Google-rangering)
const REDIRECTS = {
  "/tjenester/": "/service.html", "/tjenester": "/service.html", "/tjenester.html": "/service.html",
  "/baderom": "/bad.html", "/oppussing-av-bad": "/bad.html", "/rorleggerservice": "/service.html",
  "/om-oss/": "/om-oss.html", "/om-oss": "/om-oss.html",
  "/gratis-befaring/": "/gratis-befaring.html", "/gratis-befaring": "/gratis-befaring.html",
  "/omrader/": "/", "/blogg/": "/", "/omrader": "/", "/blogg": "/",
};
app.use((req, res, next) => {
  const to = REDIRECTS[req.path];
  return to ? res.redirect(301, to) : next();
});

// Enkel sperre mot spam: maks 5 innsendinger per IP per 10 minutter
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isEmail = (s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(s || "").trim());

app.post("/api/send-contact", async (req, res) => {
  try {
    if (limited(req.ip)) return res.status(429).json({ success: false, error: "For mange forsøk. Prøv igjen litt senere." });
    let { fields, email, name } = req.body || {};
    if (!Array.isArray(fields)) fields = [];
    fields = fields
      .slice(0, 20)
      .map((f) => ({ label: String(f.label || "").trim().slice(0, 80), value: String(f.value || "").trim().slice(0, 4000) }))
      .filter((f) => f.value);
    if (!fields.length) return res.status(400).json({ success: false, error: "Skjemaet er tomt" });
    if (!mailer) return res.status(500).json({ success: false, error: "E-posttjenesten er ikke konfigurert" });

    const rows = fields
      .map((f) => `<tr><td style="padding:6px 12px;font-weight:bold;vertical-align:top">${esc(f.label)}</td><td style="padding:6px 12px">${esc(f.value).replace(/\n/g, "<br>")}</td></tr>`)
      .join("");
    const text = fields.map((f) => `${f.label}: ${f.value}`).join("\n");
    const who = String(name || "").trim().slice(0, 80);

    await mailer.sendMail({
      from: { name: SITE_NAME, address: SMTP_USER },
      to: CONTACT_TO,
      replyTo: isEmail(email) ? String(email).trim() : undefined,
      subject: `Ny befaringsforespørsel${who ? " fra " + who : ""}`,
      text,
      html: `<h2 style="font-family:Arial,sans-serif">Ny befaringsforespørsel fra ${esc(SITE_NAME)}</h2>
        <table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows}</table>`,
    });
    return res.json({ success: true });
  } catch (err) {
    console.error("send-contact error:", err);
    return res.status(500).json({ success: false, error: "Kunne ikke sende meldingen" });
  }
});

app.use(express.static(SITE, {
  extensions: ["html"],
  setHeaders: (res, p) => {
    if (/\.html$/.test(p)) res.setHeader("Cache-Control", "no-cache");
    else if (/\.(?:css|js)$/.test(p)) res.setHeader("Cache-Control", "public, max-age=86400");
    else res.setHeader("Cache-Control", "public, max-age=2592000");
  },
}));

// GSAP (animasjoner) fra npm – brukes i sidene som /vendor/gsap/gsap.min.js
app.use("/vendor/gsap", express.static(path.join(__dirname, "node_modules", "gsap", "dist"), {
  maxAge: "30d",
}));

// Lenis (myk scrolling) fra npm – /vendor/lenis/lenis.min.js og lenis.css
app.use("/vendor/lenis", express.static(path.join(__dirname, "node_modules", "lenis", "dist"), {
  maxAge: "30d",
}));

app.use((req, res) => res.status(404).sendFile(path.join(SITE, "404.html")));

app.listen(PORT, () => console.log(`Avra Rør nettside kjører på :${PORT}`));
