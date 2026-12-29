// Plain JavaScript, no libraries. The site still reads fine without it.
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// Match the phone browser bar to the page color
$('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();

// Thin progress line while the page scrolls
const bar = document.createElement("div");
bar.className = "loadbar";
bar.setAttribute("aria-hidden", "true");
document.body.prepend(bar);
const setBar = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = max > 0 ? `${(scrollY / max) * 100}%` : "0%";
};
addEventListener("scroll", setBar, { passive: true });
addEventListener("resize", setBar);
setBar();

// Mobile menu
const menu = $(".menu");
const nav = $("#nav");
const setMenu = (open) => {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
};
menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
document.addEventListener("click", (e) => !e.target.closest(".top") && setMenu(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});

// Fade sections in as they scroll into view; neighbours follow one another
const reveals = $$(".reveal");
const showReveal = (el, n = 0) => {
  if (el.classList.contains("in")) return;
  el.style.setProperty("--d", `${n * 0.08}s`);
  el.classList.add("in");
};
const revealVisible = () => {
  reveals.forEach((el, n) => {
    const box = el.getBoundingClientRect();
    if (box.top < innerHeight * 0.92 && box.bottom > 40) showReveal(el, n % 3);
  });
};
const seen = new IntersectionObserver(
  (entries) =>
    entries
      .filter((e) => e.isIntersecting)
      .forEach((e, n) => {
        showReveal(e.target, n);
        seen.unobserve(e.target);
      }),
  { rootMargin: "0px 0px -8% 0px" },
);
reveals.forEach((el) => seen.observe(el));
if (innerHeight) revealVisible();
else reveals.forEach((el, n) => showReveal(el, n));
addEventListener("scroll", revealVisible, { passive: true });
addEventListener("resize", revealVisible);

// Highlight the current section in the menu
const links = $$('#nav a[href^="#"]:not(.cta)');
const spy = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      const link = links.find((a) => a.hash === `#${e.target.id}`);
      link.classList.toggle("now", e.isIntersecting);
    }),
  { rootMargin: "-45% 0px -54% 0px" },
);
links.forEach((a) => {
  const target = a.hash && $(a.hash);
  if (target) spy.observe(target);
});

// Copy email
$(".copy")?.addEventListener("click", async (e) => {
  const label = e.currentTarget.querySelector("span");
  try {
    await navigator.clipboard.writeText(e.currentTarget.dataset.copy);
    label.textContent = "Copied";
  } catch {
    label.textContent = "Select the address above to copy";
  }
  setTimeout(() => (label.textContent = "Copy email"), 2500);
});
