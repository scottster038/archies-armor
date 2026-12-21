// Site settings: edit these in one place.
const SITE = {
  // Archie's donation link: the GoFundMe Pro campaign parameter Rare Village gave us.
  // Every Donate button links here, and GoFundMe's script (donateSdkUrl) turns those
  // links into buttons that open the donation form in a pop-up on this page.
  // While empty, Donate buttons just scroll to the Donate section.
  donateUrl: "?campaign=874655",
  // GoFundMe Pro's embed script (from their install instructions). If GoFundMe ever
  // gives you a different address, also update the Content-Security-Policy in index.html.
  donateSdkUrl: "https://giving.gofundme.com/embedded/api/checkout/sdk/js/70982",

  // Fundraising numbers (plain numbers, no $ or commas), e.g. goal: 250000.
  // The stats, progress bar and goal amounts stay hidden until ALL THREE are set.
  // Update raised and supporters from the GoFundMe Pro campaign dashboard from time to time.
  goal: 400000,
  raised: 12370.33,
  supporters: 105,

  // Shows the "Contact Us" card when set, e.g. "family@example.com".
  contactEmail: "archiesarmor@gmail.com",

  // Family Journal: the Google Sheet's "Publish to web" CSV link
  // (File → Share → Publish to web → choose the sheet → "Comma-separated values (.csv)").
  // Columns: Date | Category | Title | Summary | Full update | Show
  updatesCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ5RwyK5KhsUI01QID50X2IgGAEns9kwpPrDH2X863QbQrRCCBHzrlAemunXYzlGkmLikkZqwVRqMAh/pub?gid=0&single=true&output=csv",
};

// Donate buttons → GoFundMe Pro donation pop-up (Rare Village's account)
if (SITE.donateUrl) {
  document.querySelectorAll("[data-donate]").forEach((link) => {
    link.href = SITE.donateUrl;
  });
  // Load GoFundMe's script only after the links above are set, because it looks for
  // links containing "campaign=" when it starts up.
  if (SITE.donateSdkUrl) {
    const sdk = document.createElement("script");
    sdk.src = SITE.donateSdkUrl;
    sdk.async = true;
    document.head.appendChild(sdk);
  }
} else {
  // No donation page yet: swap in the "opening soon" versions (marked data-donate-pending)
  // and hide the ones that assume donating works (marked data-donate-live).
  document.querySelectorAll("[data-donate-live]").forEach((el) => (el.hidden = true));
  document.querySelectorAll("[data-donate-pending]").forEach((el) => (el.hidden = false));
}

// Fundraising stats and progress bar
if (SITE.goal && SITE.raised != null && SITE.supporters != null) {
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const percent = Math.min(100, Math.round((SITE.raised / SITE.goal) * 100));
  // Early on, a small amount rounds to 0%. Show "<1%" instead, and keep a sliver of the
  // bar filled, so the first gifts still show up as progress.
  const started = SITE.raised > 0 && percent < 1;
  const barWidth = started ? 2 : percent;
  const values = {
    goal: money(SITE.goal),
    raised: money(SITE.raised),
    supporters: SITE.supporters.toLocaleString("en-US"),
    "supporters-word": SITE.supporters === 1 ? "supporter" : "supporters",
    remaining: money(Math.max(0, SITE.goal - SITE.raised)),
    percent: started ? "<1%" : percent + "%",
  };
  document.querySelectorAll("[data-stat]").forEach((el) => {
    el.textContent = values[el.dataset.stat];
  });
  document.querySelectorAll("[data-progress]").forEach((el) => {
    el.style.width = barWidth + "%";
  });
  document.querySelectorAll("[data-progress-bar]").forEach((el) => {
    el.setAttribute("aria-valuenow", percent);
    el.setAttribute("aria-valuetext", values.raised + " raised of " + values.goal + " goal");
  });
  document.querySelectorAll("[data-fund-only]").forEach((el) => (el.hidden = false));
}

// Contact card
if (SITE.contactEmail) {
  document.querySelector("[data-contact-link]").href = "mailto:" + SITE.contactEmail;
  document.querySelector("[data-contact]").hidden = false;
}

// Mobile menu
const menuBtn = document.getElementById("menu-btn");
const navLinks = document.getElementById("nav-links");
menuBtn.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
});
navLinks.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';
  })
);

// Family Journal: load updates from the Google Sheet

// Turns CSV text into rows of cells (handles quotes, commas and line breaks inside cells).
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// Accepts "11/8/2026", "2026-11-08", "November 8, 2026", etc.
function parseDate(text) {
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const d = iso ? new Date(+iso[1], iso[2] - 1, +iso[3]) : new Date(text);
  return isNaN(d) ? null : d;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function renderUpdate(u) {
  const card = el("article", "card update");

  const meta = el("div", "update-meta");
  if (u.category) meta.append(el("span", "tag", u.category));
  if (u.category && u.dateText) meta.append(" • ");
  if (u.dateText) {
    const time = el("time", "", u.date
      ? u.date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
      : u.dateText);
    if (u.date) time.dateTime = u.date.toISOString().slice(0, 10);
    meta.append(time);
  }
  card.append(meta, el("h3", "", u.title));
  if (u.summary) card.append(el("p", "", u.summary));

  if (u.full) {
    const details = el("details");
    const summary = el("summary", "", "Read Full Journal ");
    summary.append(el("i", "fa-solid fa-chevron-right"));
    details.append(summary);
    // Blank lines in the cell become separate paragraphs.
    u.full.split(/\n\s*\n/).forEach((para) => details.append(el("p", "", para.trim())));
    card.append(details);
  }
  return card;
}

async function loadUpdates() {
  const list = document.getElementById("updates-list");
  const showMessage = (msg) => list.replaceChildren(el("p", "updates-empty", msg));

  if (!SITE.updatesCsvUrl) return showMessage("Updates coming soon. Check back for news on Archie’s journey.");

  try {
    const res = await fetch(SITE.updatesCsvUrl, { cache: "no-store" });
    if (!res.ok) throw new Error(res.status);
    const [header, ...rows] = parseCsv(await res.text());

    // Find columns by header name, so column order in the sheet doesn't matter.
    const key = (h) => h.toLowerCase().replace(/[^a-z]/g, "");
    const col = Object.fromEntries(header.map((h, i) => [key(h), i]));
    const get = (row, name) => (row[col[name]] ?? "").trim();

    const updates = rows
      .map((r) => ({
        dateText: get(r, "date"),
        date: parseDate(get(r, "date")),
        category: get(r, "category"),
        title: get(r, "title"),
        summary: get(r, "summary"),
        full: get(r, "fullupdate"),
        show: get(r, "show").toLowerCase(),
      }))
      // A row appears when it has a title and Show is Yes (blank Show also counts as yes).
      .filter((u) => u.title && !["no", "n", "false", "hide"].includes(u.show))
      // Newest first, by the Date column; rows with no readable date go last.
      .sort((a, b) => (b.date ?? -Infinity) - (a.date ?? -Infinity) || 0);

    if (!updates.length) return showMessage("Updates coming soon. Check back for news on Archie’s journey.");

    // All updates go in one row that scrolls left/right when there are more than fit.
    list.replaceChildren(...updates.map(renderUpdate));
    setUpUpdateArrows(list);
  } catch (err) {
    console.error("Could not load updates:", err);
    showMessage("Updates are temporarily unavailable. Please check back soon.");
  }
}

// Prev/next arrows scroll the updates row by one card. They are hidden when every
// card already fits, and each one is disabled at its end of the row.
function setUpUpdateArrows(list) {
  const nav = document.querySelector(".updates-nav");
  const prev = document.getElementById("updates-prev");
  const next = document.getElementById("updates-next");
  if (!nav || !prev || !next) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const step = () => {
    const card = list.querySelector(".card");
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    return card ? card.getBoundingClientRect().width + gap : list.clientWidth;
  };
  const scrollByCards = (dir) =>
    list.scrollBy({ left: dir * step(), behavior: reduceMotion.matches ? "auto" : "smooth" });

  const update = () => {
    const max = list.scrollWidth - list.clientWidth;
    nav.hidden = max <= 1;
    prev.disabled = list.scrollLeft <= 1;
    next.disabled = list.scrollLeft >= max - 1;
  };

  prev.onclick = () => scrollByCards(-1);
  next.onclick = () => scrollByCards(1);
  list.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}
loadUpdates();

// Photo viewer: tapping a story photo (any <a class="zoom">) opens it full-size.
// Arrow buttons, arrow keys or a swipe move between photos; the X, Esc or a tap
// outside the photo closes it.
const lightbox = document.getElementById("lightbox");
if (lightbox && typeof lightbox.showModal === "function") {
  const zoomLinks = [...document.querySelectorAll("a.zoom")];
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  let current = 0;

  const showPhoto = (index) => {
    current = (index + zoomLinks.length) % zoomLinks.length;
    const link = zoomLinks[current];
    const caption = link.closest("figure")?.querySelector("figcaption");
    lightboxImg.src = link.href;
    lightboxImg.alt = link.querySelector("img").alt;
    lightboxCaption.textContent = caption ? caption.textContent : "";
  };

  zoomLinks.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      showPhoto(index);
      lightbox.showModal();
      document.documentElement.classList.add("lightbox-open");
    });
  });

  lightbox.addEventListener("close", () => {
    document.documentElement.classList.remove("lightbox-open");
    zoomLinks[current].focus({ preventScroll: true });
  });
  lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
  lightbox.querySelector(".lightbox-prev").addEventListener("click", () => showPhoto(current - 1));
  lightbox.querySelector(".lightbox-next").addEventListener("click", () => showPhoto(current + 1));

  // A tap on the dark area around the photo closes the viewer.
  lightbox.addEventListener("click", (event) => {
    if (!event.target.closest("img, button, figcaption")) lightbox.close();
  });
  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showPhoto(current - 1);
    if (event.key === "ArrowRight") showPhoto(current + 1);
  });

  // Swipe left or right on a phone to change photos.
  let touchStartX = null;
  lightbox.addEventListener("touchstart", (event) => {
    touchStartX = event.touches.length === 1 ? event.touches[0].clientX : null;
  }, { passive: true });
  lightbox.addEventListener("touchend", (event) => {
    if (touchStartX === null) return;
    const moved = event.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(moved) > 50) showPhoto(current + (moved < 0 ? 1 : -1));
  });
}

// "Learn more" pop-up for the three tiles in Understanding CACNA1A.
// Each tile button has data-learn="x"; its text lives in <template id="learn-x"> in index.html.
const learnDialog = document.getElementById("learn-dialog");
if (learnDialog && typeof learnDialog.showModal === "function") {
  const tiles = [...document.querySelectorAll("[data-learn]")];
  const learnTitle = document.getElementById("learn-title");
  const learnIcon = document.getElementById("learn-icon");
  const learnBody = document.getElementById("learn-body");
  const learnNext = learnDialog.querySelector(".learn-next");
  let learnIndex = 0;

  const showLearn = (index) => {
    learnIndex = (index + tiles.length) % tiles.length;
    const template = document.getElementById("learn-" + tiles[learnIndex].dataset.learn);
    learnTitle.textContent = template.dataset.title;
    learnIcon.className = "fa-solid " + template.dataset.icon;
    learnBody.replaceChildren(template.content.cloneNode(true));
    learnBody.scrollTop = 0;
    const nextTitle = document.getElementById("learn-" + tiles[(learnIndex + 1) % tiles.length].dataset.learn).dataset.title;
    learnNext.firstChild.textContent = "Next: " + nextTitle + " ";
  };

  tiles.forEach((tile, index) => {
    tile.addEventListener("click", () => {
      showLearn(index);
      learnDialog.showModal();
      document.documentElement.classList.add("learn-open");
    });
  });

  learnDialog.addEventListener("close", () => {
    document.documentElement.classList.remove("learn-open");
    tiles[learnIndex].focus({ preventScroll: true });
  });
  learnDialog.querySelector(".learn-close").addEventListener("click", () => learnDialog.close());
  learnNext.addEventListener("click", () => showLearn(learnIndex + 1));
  learnDialog.addEventListener("click", (event) => {
    if (event.target === learnDialog) learnDialog.close();      // tap on the dark backdrop
    if (event.target.closest("a[href^='#']")) learnDialog.close(); // in-page link, e.g. to the roadmap
  });
}

// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Share button: native share sheet on phones, copy link on desktop.
// Share icons appear in the Spread the Word card and in the footer.
// Facebook and X are plain links in index.html. Instagram has no web share link,
// so its button copies the site link for pasting into a story, bio or message.
const SHARE_URL = "https://www.archiesarmor.com/";
const cardShareStatus = document.getElementById("share-status");
let shareStatusTimer;

function showShareStatus(statusEl, message, ms = 2500) {
  statusEl.textContent = message;
  clearTimeout(shareStatusTimer);
  shareStatusTimer = setTimeout(() => (statusEl.textContent = ""), ms);
}

async function copyShareLink(statusEl, successMessage, ms) {
  try {
    await navigator.clipboard.writeText(SHARE_URL);
    showShareStatus(statusEl, successMessage, ms);
  } catch {
    // Clipboard blocked (old browser or not https): show the link to copy by hand.
    showShareStatus(statusEl, "Copy this link: " + SHARE_URL, 8000);
  }
}

const SHARE_DATA = {
  title: "Archie's Armor",
  text: "Help fund personalized genetic medicine for Archie's rare CACNA1A variant.",
  url: SHARE_URL,
};

// Opens the phone's share sheet, which hands off to the installed apps.
// Returns false only if the sheet could not open (closing it counts as success).
async function openShareSheet() {
  try {
    await navigator.share(SHARE_DATA);
    return true;
  } catch (err) {
    return err.name === "AbortError";
  }
}

// On phones and tablets the icons open the share sheet instead of the web pages,
// because a website cannot open a specific app's share screen directly.
const useShareSheet = Boolean(navigator.share) && window.matchMedia("(pointer: coarse)").matches;

document.getElementById("share-button").addEventListener("click", async () => {
  if (!navigator.share) return copyShareLink(cardShareStatus, "Link copied!");
  await openShareSheet();
});

// Facebook and X icons: share sheet on phones, the plain web link everywhere else.
if (useShareSheet) {
  document.querySelectorAll(".share-links a, .footer-social a").forEach((link) => {
    link.addEventListener("click", async (event) => {
      event.preventDefault();
      if (!(await openShareSheet())) window.location.href = link.href;
    });
  });
}

// Each Instagram button reports in the status line named by its data-share-instagram attribute.
document.querySelectorAll("[data-share-instagram]").forEach((button) => {
  const statusEl = document.getElementById(button.dataset.shareInstagram);
  button.addEventListener("click", async () => {
    if (useShareSheet && (await openShareSheet())) return;
    copyShareLink(statusEl, "Link copied! Paste it into your Instagram story, bio or a message.", 5000);
  });
});
