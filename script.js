// shortcut: aanvragen gaan via het e-mailprogramma van de bezoeker; vervang door een PHP-handler zodra de hosting bekend is.
const EMAIL = "info@partyverhuurhaaglanden.nl";

document.querySelectorAll("[data-year]").forEach(el => (el.textContent = new Date().getFullYear()));

/* ---------- Mobiel menu ---------- */
const menuBtn = document.querySelector(".menu-btn");
const menu = document.getElementById("menu");
menuBtn.addEventListener("click", () => {
  const open = menuBtn.getAttribute("aria-expanded") !== "true";
  menuBtn.setAttribute("aria-expanded", open);
  menu.classList.toggle("open", open);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { menuBtn.click(); menuBtn.focus(); }
});

/* ---------- Hero: lichtbundel volgt de muis ---------- */
const hero = document.querySelector(".hero");
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
if (hero && fine) {
  hero.addEventListener("mousemove", e => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--x", `${e.clientX - r.left}px`);
    hero.style.setProperty("--y", `${e.clientY - r.top}px`);
  });
}

/* ---------- Soundcheck: een beat op 124 BPM, gemaakt in de browser. De hero pulseert mee. ---------- */
const scBtn = document.querySelector("[data-soundcheck]");
if (scBtn) {
  const BPM = 124, STEP = 60 / BPM / 2; // achtste noten
  const heroImg = document.querySelector(".hero-img");
  const heroLight = document.querySelector(".hero-light");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let ctx, master, noise, timer, nextTime, step;

  const kick = t => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.45);
  };
  const hiss = (t, freq, len, vol) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise;
    f.type = freq > 4000 ? "highpass" : "bandpass";
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(master);
    s.start(t); s.stop(t + len);
  };
  const bass = t => {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.value = [55, 55, 65.41, 49][Math.floor(step / 16) % 4];
    f.type = "lowpass"; f.frequency.value = 380;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + STEP * 0.9);
    o.connect(f).connect(g).connect(master);
    o.start(t); o.stop(t + STEP);
  };
  const pulse = () => {
    if (calm.matches) return;
    heroImg.animate([{ scale: 1.035, filter: "brightness(1.25)" }, { scale: 1, filter: "brightness(1)" }], { duration: 380, easing: "cubic-bezier(.2,.7,.3,1)" });
    heroLight.animate([{ opacity: 1, scale: 1.12 }, { opacity: .5, scale: 1 }], { duration: 420, easing: "ease-out" });
  };
  const schedule = () => {
    while (nextTime < ctx.currentTime + 0.12) {
      const bar = step % 8;
      if (step % 2 === 0) { kick(nextTime); setTimeout(pulse, (nextTime - ctx.currentTime) * 1000); }
      else { hiss(nextTime, 8000, 0.06, 0.35); bass(nextTime); }
      if (bar === 2 || bar === 6) hiss(nextTime, 1500, 0.18, 0.5);
      nextTime += STEP; step++;
    }
  };
  const startBeat = () => {
    ctx ??= new AudioContext();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    master = ctx.createGain();
    master.gain.value = 0.45;
    master.connect(ctx.destination);
    ctx.resume();
    nextTime = ctx.currentTime + 0.05; step = 0;
    timer = setInterval(schedule, 25);
  };
  const stopBeat = () => {
    clearInterval(timer);
    master?.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  };
  scBtn.addEventListener("click", () => {
    const on = scBtn.getAttribute("aria-pressed") !== "true";
    scBtn.setAttribute("aria-pressed", on);
    scBtn.querySelector("[data-soundcheck-label]").textContent = on ? "Stop soundcheck" : "Soundcheck";
    on ? startBeat() : stopBeat();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && scBtn.getAttribute("aria-pressed") === "true") scBtn.click(); });
}

/* ---------- Aanvraagformulier ---------- */
const form = document.getElementById("request-form");
if (form) {
  const el = form.elements;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  el.datum.min = today;

  // Vooraf invullen vanaf een knop elders op de site: ?onderdeel=dj-set of ?type=Bruiloft
  const params = new URLSearchParams(location.search);
  const part = params.get("onderdeel");
  if (part) form.querySelectorAll('[name="onderdelen"]').forEach(c => (c.checked = c.value === part));
  const type = params.get("type");
  if (type && [...el.type.options].some(o => o.value === type)) el.type.value = type;

  const checks = [
    ["naam", () => el.naam.value.trim() !== ""],
    ["email", () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.email.value.trim())],
    ["datum", () => el.datum.value !== "" && el.datum.value >= today],
    ["locatie", () => el.locatie.value.trim() !== ""],
    ["type", () => el.type.value !== ""],
    ["onderdelen", () => form.querySelectorAll('[name="onderdelen"]:checked').length > 0],
    ["bericht", () => el.bericht.value.trim() !== ""],
  ];
  const show = (name, ok) => {
    const field = name === "onderdelen" ? document.getElementById("onderdelen") : el[name];
    field.setAttribute("aria-invalid", !ok);
    document.getElementById(`err-${name}`).hidden = ok;
  };

  form.addEventListener("submit", e => {
    e.preventDefault();
    let first = null;
    for (const [name, valid] of checks) {
      const ok = valid();
      show(name, ok);
      if (!ok && !first) first = name === "onderdelen" ? form.querySelector('[name="onderdelen"]') : el[name];
    }
    if (first) { first.focus(); return; }

    const parts = [...form.querySelectorAll('[name="onderdelen"]:checked')].map(c => c.nextElementSibling.textContent);
    const body = [
      `Naam: ${el.naam.value.trim()}`,
      `E-mail: ${el.email.value.trim()}`,
      `Telefoon: ${el.telefoon.value.trim() || "-"}`,
      `Datum: ${el.datum.value}`,
      `Locatie: ${el.locatie.value.trim()}`,
      `Type feest: ${el.type.value}`,
      `Gewenste apparatuur: ${parts.join(", ")}`,
      "",
      el.bericht.value.trim(),
    ].join("\n");
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Aanvraag ${el.type.value} op ${el.datum.value}`)}&body=${encodeURIComponent(body)}`;
    const status = form.querySelector("[data-status]");
    status.textContent = "Bijna klaar: je e-mailprogramma is geopend met je aanvraag erin. Verstuur die e-mail, dan is je aanvraag bij ons binnen.";
    status.hidden = false;
  });

  // Fout verdwijnt zodra het veld klopt
  form.addEventListener("input", e => {
    const name = e.target.name;
    const check = checks.find(([n]) => n === name);
    if (check && e.target.closest("[aria-invalid='true'], .options[aria-invalid='true']")) show(name, check[1]());
  });
}
