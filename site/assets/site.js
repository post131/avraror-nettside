/* Avra Rør – felles skript: meny, skjema og samtykke til Google Ads-måling. */
{
  // ---- Mobilmeny ----
  const btn = document.querySelector(".menu-btn");
  const nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // ---- Samtykke: Google Ads-taggen lastes først når besøkende sier ja ----
  const ADS_ID = "AW-17847342826"; // Sjekk at dette er Avra Rør sin egen Google Ads-konto
  const KEY = "avra-samtykke";
  // Konverteringshandlinger i Google Ads (opprettet 9. des. 2026)
  const CONV_TELEFON = ADS_ID + "/F94HCOSA_8gdEOqto75C"; // Klikk på telefonnummer (nettside)
  const CONV_SKJEMA = ADS_ID + "/nd8hCOeA_8gdEOqto75C";  // Skjema sendt – gratis befaring
  // Telle klikk på telefonnumre (bare når taggen er lastet, dvs. etter samtykke)
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a && window.gtag) window.gtag("event", "conversion", { send_to: CONV_TELEFON, value: 1.0, currency: "NOK" });
  });
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} },
  };
  function loadAds() {
    if (!ADS_ID || window.__adsLoaded) return;
    window.__adsLoaded = true;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ADS_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ADS_ID);
  }
  const banner = document.getElementById("consent");
  const choice = store.get();
  if (choice === "ja") loadAds();
  else if (!choice && banner) banner.classList.add("show");
  if (banner) {
    banner.querySelector("[data-yes]").addEventListener("click", () => { store.set("ja"); banner.classList.remove("show"); loadAds(); });
    banner.querySelector("[data-no]").addEventListener("click", () => { store.set("nei"); banner.classList.remove("show"); });
  }
  document.querySelectorAll("[data-consent-reset]").forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); store.set(""); if (banner) banner.classList.add("show"); })
  );

  // ---- Befaringsskjema ----
  const form = document.getElementById("befaring");
  if (form) {
    // Forvalg av «Hva gjelder det?» fra lenker som gratis-befaring.html?gjelder=bad
    const pre = { bad: "Oppussing av bad", lekkasje: "Lekkasje / akutt problem", bereder: "Varmtvannsbereder", avlop: "Tette rør / avløp", service: "Annet" };
    const g = new URLSearchParams(location.search).get("gjelder");
    if (g && pre[g] && form.elements.gjelder) form.elements.gjelder.value = pre[g];
    const msg = form.querySelector(".msg");
    const submit = form.querySelector('button[type="submit"]');
    const rules = {
      navn: (v) => v.length >= 2 || "Skriv inn navnet ditt.",
      telefon: (v) => /^(\+?47)?\s*[2-9](\s*\d){7}$/.test(v.replace(/[\s-]/g, "")) || "Skriv inn et norsk telefonnummer med 8 siffer.",
      epost: (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || "Skriv inn en gyldig e-postadresse.",
      postnr: (v) => v === "" || /^\d{4}$/.test(v) || "Postnummeret skal ha 4 siffer.",
      beskrivelse: (v) => v.length >= 10 || "Beskriv kort hva du trenger hjelp til.",
    };
    function check(el) {
      const rule = rules[el.name];
      if (!rule) return true;
      const res = rule(el.value.trim());
      const wrap = el.closest(".field");
      const ok = res === true;
      wrap.classList.toggle("bad", !ok);
      el.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok) wrap.querySelector(".err").textContent = res;
      return ok;
    }
    form.querySelectorAll("input,textarea").forEach((el) =>
      el.addEventListener("blur", () => { if (el.value) check(el); })
    );
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      msg.className = "msg";
      let first = null;
      Object.keys(rules).forEach((n) => { const el = form.elements[n]; if (el && !check(el) && !first) first = el; });
      if (first) { first.focus(); return; }
      if (form.elements.nettside && form.elements.nettside.value) return; // honeypot
      const labels = { navn: "Navn", telefon: "Telefon", epost: "E-post", adresse: "Adresse", postnr: "Postnummer",
        kundetype: "Kundetype", gjelder: "Hva gjelder det", beskrivelse: "Beskrivelse", tidspunkt: "Når passer det" };
      const fields = [];
      Object.keys(labels).forEach((n) => {
        const el = form.elements[n];
        const v = el ? String(el.value || "").trim() : "";
        if (v) fields.push({ label: labels[n], value: v });
      });
      submit.disabled = true;
      submit.textContent = "Sender …";
      try {
        const r = await fetch("/api/send-contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fields, email: form.elements.epost.value.trim(), name: form.elements.navn.value.trim() }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.success) throw new Error(j.error || "feil");
        form.reset();
        msg.className = "msg ok";
        msg.textContent = "Takk! Vi har fått forespørselen din og tar kontakt i løpet av neste arbeidsdag.";
        if (window.gtag) {
          window.gtag("event", "generate_lead");
          window.gtag("event", "conversion", { send_to: CONV_SKJEMA, value: 1.0, currency: "NOK" });
        }
      } catch (err) {
        msg.className = "msg no";
        msg.textContent = "Beklager, meldingen ble ikke sendt. Ring oss på 468 73 123 eller send e-post til post@avraror.no.";
      } finally {
        submit.disabled = false;
        submit.textContent = "Send forespørsel";
      }
    });
  }

  // Respekter «redusert bevegelse»: stopp autoavspilling av video
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll("video[autoplay]").forEach((v) => { v.removeAttribute("autoplay"); v.pause(); v.controls = true; });
  }

  // Flytende «Avtal gratis befaring i dag»-knapp: vises etter hero, skjules ved andre befaringsknapper og bunnen
  const fc = document.querySelector(".float-cta");
  if (fc) {
    const others = Array.from(document.querySelectorAll('a[href="gratis-befaring.html"].btn')).filter((a) => a !== fc && !a.closest(".callbar") && !a.closest("header"));
    const foot = document.querySelector("footer.foot");
    const tick = () => {
      const vh = window.innerHeight;
      const past = window.scrollY > vh * 0.8;
      const clash = others.some((a) => { const r = a.getBoundingClientRect(); return r.top < vh && r.bottom > 0; });
      const atFoot = foot && foot.getBoundingClientRect().top < vh;
      const on = past && !clash && !atFoot;
      fc.classList.toggle("on", on);
      fc.tabIndex = on ? 0 : -1;
      fc.setAttribute("aria-hidden", on ? "false" : "true");
    };
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    tick();
  }

  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
}
