/* Avra Rør – animasjoner med GSAP.
   Siden fungerer fullt ut uten dette skriptet: alt innhold er synlig som standard,
   og besøkende som har slått på «redusert bevegelse» får ingen animasjoner. */
(() => {
  const root = document.documentElement;
  const done = () => root.classList.remove("anim-wait");
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!window.gsap || reduce) { done(); return; }

  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  if (ST) gsap.registerPlugin(ST);
  if (window.SplitText) gsap.registerPlugin(window.SplitText);

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const ease = "power3.out";
  const small = matchMedia("(max-width: 760px)").matches; // lettere animasjoner på mobil
  const lift = small ? 16 : 28;

  // ---- Myk scrolling (Lenis), synkronisert med GSAP/ScrollTrigger ----
  // På mobil brukes telefonens egen scrolling; Lenis gjelder mus og styreflate.
  if (window.Lenis) {
    const header = $(".top");
    const lenis = new window.Lenis({
      duration: 1.1,
      anchors: { offset: header ? -header.offsetHeight - 12 : 0 },
    });
    window.lenis = lenis;
    if (ST) lenis.on("scroll", ST.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // ---- 1. Hero: tittel linje for linje, bilde som zoomer rolig ut ----
  const hero = $(".hero2");
  if (hero) {
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fonts.then(() => {
      const h1 = $("h1", hero);
      let split = null;
      let lines = [h1];
      if (window.SplitText && h1) {
        split = window.SplitText.create(h1, { type: "lines", mask: "lines" });
        lines = split.lines;
      }
      const tl = gsap.timeline({ defaults: { ease }, onComplete: () => split && split.revert() });
      if (!small) tl.from($(".pic img", hero), { scale: 1.12, duration: 2.6, ease: "power2.out" }, 0);
      tl.from($(".kicker", hero), { y: 14, opacity: 0, duration: 0.6 }, 0.1)
        .from(lines, { yPercent: 105, opacity: split ? 1 : 0, duration: 0.9, stagger: 0.12 }, 0.2)
        .from([$(".lead", hero), $(".actions", hero)], { y: 20, opacity: 0, duration: 0.7, stagger: 0.1 }, "-=0.5")
        .from($$(".checks li", hero), { x: -12, opacity: 0, duration: 0.5, stagger: 0.08 }, "-=0.4")
        .from($(".stamp", hero), { y: 24, scale: 0.92, opacity: 0, duration: 0.8, ease: "back.out(1.6)" }, "-=0.6");
      done(); // startverdiene er satt av GSAP – nå kan CSS-skjulingen fjernes
    });
  } else {
    done();
  }

  if (!ST) return;

  // ---- 2. Godkjenninger: merkene kommer inn ett for ett ----
  const bdg = $$(".badges .bdg");
  if (bdg.length) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: ".badges", start: "top 92%", once: true } });
    tl.from(bdg, { y: 18, opacity: 0, duration: 0.6, stagger: 0.12, ease })
      .from($$(".seal", $(".badges")), { scale: 0.6, rotate: -20, duration: 0.6, stagger: 0.12, ease: "back.out(2)" }, 0.1);
  }

  // ---- 4. «Slik jobber vi»: et rør fylles og tenner hvert steg ----
  $$(".steps").forEach((ol) => {
    const items = $$("li", ol);
    ol.classList.add("piped");
    gsap.set(items, { "--lit": 0 });
    const tl = gsap.timeline({
      scrollTrigger: { trigger: ol, start: "top 82%", end: small ? "bottom 70%" : "bottom 60%", scrub: 0.6 },
    });
    items.forEach((li) => {
      const pipe = document.createElement("span");
      pipe.className = "pipe";
      pipe.setAttribute("aria-hidden", "true");
      li.prepend(pipe);
      tl.to(li, { "--lit": 1, duration: 0.25, ease: "none" })
        .fromTo(pipe, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: "none" }, "<");
    });
  });

  // ---- 5. Mittanbud: tallet teller opp, stjernene fylles ----
  const big = $(".score .big");
  if (big) {
    const target = parseFloat(big.textContent.replace(",", "."));
    if (!isNaN(target)) {
      const n = { v: 1 };
      const show = () => { big.textContent = n.v.toFixed(1).replace(".", ","); };
      big.setAttribute("aria-label", big.textContent);
      gsap.to(n, {
        v: target, duration: 3.6, ease: "power1.inOut", delay: 0.3, onUpdate: show,
        scrollTrigger: { trigger: big, start: "top 78%", once: true },
      });
      show();
    }
  }
  $$(".review .stars").forEach((el) => {
    el.innerHTML = Array.from(el.textContent.trim()).map((c) => '<span aria-hidden="true">' + c + "</span>").join("");
  });
  // Stjernene tennes én og én (1 → 5) i hver omtale, rolig nok til at man ser det
  $$(".reviews").forEach((wrap) => {
    const rows = $$(".stars", wrap);
    if (!rows.length) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: "top 78%", once: true }, delay: 0.4 });
    rows.forEach((row, r) => {
      const stars = $$("span", row);
      gsap.set(stars, { display: "inline-block" });
      tl.from(stars, { scale: 0, opacity: 0, duration: 0.5, stagger: 0.45, ease: "back.out(2.2)" }, r * 0.35);
    });
  });

  // ---- 6. Resten av siden: rolig inntoning når man scroller ----
  const sel = [
    ".band .head", ".band .wrap > .kicker", ".band .wrap > h2", ".brands-head",
    ".tile", ".svc-list a", ".dept", ".svc-grid a", ".gallery figure", ".who > div", ".review",
    ".brands span", ".faq2 > div", ".faq details", ".cta > *", ".card2", ".service",
  ].join(",");
  const els = $$(sel).filter((el) =>
    !el.closest(".hero2, .page-head") && !(el.parentElement && el.parentElement.closest(sel))
  );
  if (els.length) {
    gsap.set(els, { opacity: 0, y: lift });
    ST.batch(els, {
      start: "top 90%",
      once: true,
      onEnter: (batch) => {
        // Elementer man allerede har scrollet forbi vises med en gang (f.eks. ved hopp til #lenke)
        const above = batch.filter((el) => el.getBoundingClientRect().bottom < 0);
        const inView = batch.filter((el) => above.indexOf(el) < 0);
        if (above.length) gsap.set(above, { opacity: 1, y: 0, overwrite: true });
        gsap.to(inView, {
          opacity: 1, y: 0, duration: 0.8, ease, overwrite: true, clearProps: "transform",
          stagger: Math.min(0.09, 0.6 / Math.max(inView.length, 1)),
        });
      },
    });
  }

  // Bilder som lastes etter oppstart kan endre høyden på siden
  window.addEventListener("load", () => ST.refresh());
})();
