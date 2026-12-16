/* Creator Operator – site scripts */

/* ---------- CONFIG (fill these in later) ----------
   STREAM: Cloudflare Stream embed. Example iframe URL:
   https://customer-XXXXXXXX.cloudflarestream.com/VIDEO_ID/iframe
   Leave empty to show the placeholder.
   KLAVIYO: public "Site ID" (6 characters, safe to expose) + optional list ID.
   Leave COMPANY_ID empty and the form falls back to opening an email to liam@createrops.com.
---------------------------------------------------- */
const CONFIG = {
  STREAM_IFRAME_URL: "https://customer-vpgsdf07cc71w46z.cloudflarestream.com/54bdbe5a5796d5370923d859cdcfb8d5/iframe",
  KLAVIYO_COMPANY_ID: "RL3R5f",
  KLAVIYO_LIST_ID: "",
  KLAVIYO_EVENT_NAME: "Discovery Call Application",
  FALLBACK_EMAIL: "liam@createrops.com",
};

/* Mobile menu */
(function () {
  const btn = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!btn || !links) return;
  btn.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
  links.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      links.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    }
  });
})();

/* VSL video: poster first, load the player on click (faster page, better first impression) */
(function () {
  const frame = document.querySelector("[data-vsl]");
  const poster = frame && frame.querySelector(".poster");
  if (!frame || !poster || !CONFIG.STREAM_IFRAME_URL) return;
  poster.addEventListener("click", function () {
    const iframe = document.createElement("iframe");
    iframe.src = CONFIG.STREAM_IFRAME_URL + "?autoplay=true&preload=auto";
    iframe.title = "Creator Operator: how it works (video)";
    iframe.allow = "accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;";
    iframe.setAttribute("allowfullscreen", "");
    frame.innerHTML = "";
    frame.appendChild(iframe);
  });
})();

/* Footer year */
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

/* Application form */
(function () {
  const form = document.getElementById("apply-form");
  if (!form) return;
  const status = form.querySelector(".form-status");
  const submit = form.querySelector('button[type="submit"]');

  function show(kind, msg) {
    status.className = "form-status show " + kind;
    status.textContent = msg;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (form.website && form.website.value) return; // honeypot
    const d = Object.fromEntries(new FormData(form).entries());
    delete d.website;

    if (!CONFIG.KLAVIYO_COMPANY_ID) {
      // Not connected yet: open the visitor's email app instead of pretending it was sent.
      const body = Object.entries({
        Name: d.name,
        Email: d.email,
        "Platform / handle": d.handle,
        "Audience size": d.audience,
        "What I teach or coach": d.topic,
        "Current offer": d.offer,
        "What I've tried": d.tried,
      })
        .map(([k, v]) => k + ": " + (v || ""))
        .join("\n");
      window.location.href =
        "mailto:" + CONFIG.FALLBACK_EMAIL +
        "?subject=" + encodeURIComponent("Discovery call application") +
        "&body=" + encodeURIComponent(body);
      show("ok", "Your email app should open with your application ready to send. If it doesn't, email us at " + CONFIG.FALLBACK_EMAIL + ".");
      return;
    }

    submit.disabled = true;
    submit.textContent = "Sending…";
    const [first, ...rest] = (d.name || "").trim().split(" ");
    const profile = {
      data: {
        type: "profile",
        attributes: {
          email: d.email,
          first_name: first,
          last_name: rest.join(" "),
          properties: {
            handle: d.handle,
            audience_size: d.audience,
            topic: d.topic,
            current_offer: d.offer,
            tried_so_far: d.tried,
            source: "createrops.com application",
          },
        },
      },
    };
    try {
      const base = "https://a.klaviyo.com/client";
      const headers = { "Content-Type": "application/json", revision: "2024-10-15" };
      const q = "?company_id=" + encodeURIComponent(CONFIG.KLAVIYO_COMPANY_ID);
      // 1) Event: this is what the internal-alert flow in Klaviyo triggers on.
      const ev = await fetch(base + "/events/" + q, {
        method: "POST",
        headers,
        body: JSON.stringify({
          data: {
            type: "event",
            attributes: {
              properties: { ...profile.data.attributes.properties },
              metric: { data: { type: "metric", attributes: { name: CONFIG.KLAVIYO_EVENT_NAME } } },
              profile,
            },
          },
        }),
      });
      if (!ev.ok) throw new Error("event " + ev.status);
      // 2) Optional: add to list (only if consent box ticked).
      if (CONFIG.KLAVIYO_LIST_ID && d.consent) {
        await fetch(base + "/subscriptions/" + q, {
          method: "POST",
          headers,
          body: JSON.stringify({
            data: {
              type: "subscription",
              attributes: { profile, custom_source: "createrops.com application" },
              relationships: { list: { data: { type: "list", id: CONFIG.KLAVIYO_LIST_ID } } },
            },
          }),
        });
      }
      form.reset();
      show("ok", "Thank you. Your application is in. We read every one personally and will reply by email.");
    } catch (err) {
      show("err", "Something went wrong. Please email us directly at " + CONFIG.FALLBACK_EMAIL + ".");
    } finally {
      submit.disabled = false;
      submit.textContent = "Submit application";
    }
  });
})();


/* ---------- Motion ---------- */
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hero: headline words slide up, other hero items fade in one after another.
  const hero = document.querySelector(".hero");
  if (hero && !reduce) {
    let i = 0;
    const split = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            const inner = document.createElement("span"); inner.textContent = part; inner.style.setProperty("--i", i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    };
    const h1 = hero.querySelector("h1");
    if (h1) { h1.setAttribute("aria-label", h1.textContent); split(h1); }
    const seq = [[".eyebrow", 0.05], [".lead", 0.55], [".btn-row", 1.9], [".trust", 2.1]];
    seq.forEach(([sel, d]) => { const el = hero.querySelector(sel); if (el) { el.classList.add("hero-in"); el.style.setProperty("--d", d + "s"); } });
  }

  // Scroll reveal
  const targets = document.querySelectorAll(
    ".section .container > *, .section .grid-3 > *, .section .grid-2 > *, .card, .stat, .step, .feature, details"
  );
  const seen = new Set();
  const els = [...targets].filter((el) => !el.closest(".hero") && !seen.has(el) && seen.add(el));
  if (reduce || !("IntersectionObserver" in window)) return;
  els.forEach((el) => {
    el.classList.add("reveal");
    const sibs = [...el.parentElement.children];
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 0.08 + "s");
  });
  const countUp = (b) => {
    const m = b.textContent.trim().match(/^(\d+)(.*)$/);
    if (!m) return;
    const end = +m[1], rest = m[2], t0 = performance.now(), dur = 1300;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      b.textContent = Math.round(end * e) + rest;
      if (k < 1) requestAnimationFrame(tick);
    };
    b.textContent = "0" + rest;
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      if (en.target.matches(".stat")) { const b = en.target.querySelector("b"); if (b) countUp(b); }
      io.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  els.forEach((el) => io.observe(el));
})();
