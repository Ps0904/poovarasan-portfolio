// Plain JavaScript, no libraries. The site still reads fine without it.
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// Match the phone browser bar to the page color
$('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();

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
const seen = new IntersectionObserver(
  (entries) =>
    entries
      .filter((e) => e.isIntersecting)
      .forEach((e, n) => {
        e.target.style.setProperty("--d", `${n * 0.08}s`);
        e.target.classList.add("in");
        seen.unobserve(e.target);
      }),
  { rootMargin: "0px 0px -8% 0px" },
);
$$(".reveal").forEach((el) => seen.observe(el));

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
links.forEach((a) => spy.observe($(a.hash)));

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
