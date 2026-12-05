const THEMES = [{"id": "catppuccin", "name": "Catppuccin"}, {"id": "catppuccin-latte", "name": "Catppuccin Latte"}, {"id": "ethereal", "name": "Ethereal"}, {"id": "everforest", "name": "Everforest"}, {"id": "flexoki-light", "name": "Flexoki Light"}, {"id": "gruvbox", "name": "Gruvbox"}, {"id": "hackerman", "name": "Hackerman"}, {"id": "kanagawa", "name": "Kanagawa"}, {"id": "last-horizon", "name": "Last Horizon"}, {"id": "lumon", "name": "Lumon"}, {"id": "lupine", "name": "Lupine"}, {"id": "matte-black", "name": "Matte Black"}, {"id": "miasma", "name": "Miasma"}, {"id": "nord", "name": "Nord"}, {"id": "osaka-jade", "name": "Osaka Jade"}, {"id": "retro-82", "name": "Retro 82"}, {"id": "ristretto", "name": "Ristretto"}, {"id": "rose-pine", "name": "Rosé Pine"}, {"id": "solitude", "name": "Solitude"}, {"id": "tokyo-night", "name": "Tokyo Night"}, {"id": "vantablack", "name": "Vantablack"}, {"id": "white", "name": "White"}];
const root = document.documentElement;
const names = document.getElementById("names"), stage = document.getElementById("stage"), picker = document.getElementById("picker");
const byId = Object.fromEntries(THEMES.map(t => [t.id, t]));
if (!byId[root.dataset.theme]) root.dataset.theme = "tokyo-night";

const themeColorMeta = document.querySelector('meta[name="theme-color"]');

function set(id) {
  root.classList.add("no-tr");
  root.dataset.theme = id;
  try { localStorage.setItem("omareader-site-theme", id); } catch (e) {}
  document.getElementById("pname").textContent = id;
  if (themeColorMeta) {
    const bg = getComputedStyle(root).getPropertyValue("--t-bg").trim();
    if (bg) themeColorMeta.setAttribute("content", bg);
  }
  names.querySelectorAll("button").forEach(b => {
    if (b.dataset.t === id) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-tr")));
}
function apply(id, frosted, after) {
  const go = () => { set(id); after && after(); };
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
  if (frosted) root.classList.add("frost");
  document.startViewTransition(go).finished.finally(() => root.classList.remove("frost"));
}

THEMES.forEach((t, i) => {
  if (i) names.insertAdjacentHTML("beforeend", '<span class="sep">/</span>');
  const b = document.createElement("button");
  b.type = "button"; b.textContent = t.name; b.dataset.t = t.id;
  b.onclick = () => apply(t.id);
  names.append(b);
});

/* Picker */
let at = 0, open = false, returnFocusTo = null;
const pickerButtons = [document.getElementById("close"), document.getElementById("prev"), document.getElementById("next")];
const cards = THEMES.map((t, i) => {
  const c = document.createElement("div");
  c.className = "pcard"; c.dataset.theme = t.id;
  c.innerHTML = '<div class="shot"><div class="w">omareader</div><div class="l" style="width:62%"></div><div class="cmd">$ curl -fsSL https://omareader.com/install | bash</div><div class="cols3"><i></i><i></i><i></i></div></div>';
  c.onclick = () => i === at ? choose() : show(i);
  stage.append(c);
  return c;
});
function show(i) {
  at = (i + THEMES.length) % THEMES.length;
  cards.forEach((c, j) => {
    let d = j - at;
    if (d > THEMES.length / 2) d -= THEMES.length;
    if (d < -THEMES.length / 2) d += THEMES.length;
    const far = Math.abs(d);
    c.classList.toggle("on", d === 0);
    c.style.zIndex = 10 - far;
    c.style.opacity = far > 2 ? 0 : 1;
    c.style.pointerEvents = far > 2 ? "none" : "";
    c.style.transform = d === 0 ? "none" : `translateX(${Math.sign(d) * (6 + far * 12)}%) scale(.88)`;
    c.style.filter = d === 0 ? "none" : "brightness(.55)";
  });
  const t = THEMES[at];
  document.getElementById("pickname").innerHTML = t.name + "<small>← → browse · enter apply · esc close</small>";
}
function openPicker() {
  returnFocusTo = document.activeElement;
  open = true;
  picker.hidden = false;
  show(Math.max(0, THEMES.findIndex(t => t.id === root.dataset.theme)));
  pickerButtons[0].focus();
}
function closePicker() {
  open = false;
  picker.hidden = true;
  if (returnFocusTo && typeof returnFocusTo.focus === "function") returnFocusTo.focus();
  returnFocusTo = null;
}
function choose() { apply(THEMES[at].id, true, closePicker); }
document.getElementById("open").onclick = () => open ? closePicker() : openPicker();
document.getElementById("close").onclick = closePicker;
document.getElementById("prev").onclick = () => show(at - 1);
document.getElementById("next").onclick = () => show(at + 1);
picker.addEventListener("click", e => { if (e.target === picker) closePicker(); });
addEventListener("keydown", e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
  if (!typing && e.key.toLowerCase() === "t" && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); return open ? closePicker() : openPicker(); }
  if (!open) return;
  if (e.key === "Tab") {
    const first = pickerButtons[0], last = pickerButtons[pickerButtons.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  else if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
  else if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
  else if (e.key === "Enter") { e.preventDefault(); choose(); }
  else if (e.key === "Escape") { e.preventDefault(); closePicker(); }
});
let sx = null;
picker.addEventListener("touchstart", e => sx = e.touches[0].clientX, { passive: true });
picker.addEventListener("touchend", e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 44) show(at + (dx < 0 ? 1 : -1)); sx = null; });

/* Popup switches turn the example page's theme off and on */
const all = document.getElementById("all"), site = document.getElementById("site"), page = document.getElementById("page");
[all, site].forEach(b => b.onclick = () => {
  b.setAttribute("aria-checked", b.getAttribute("aria-checked") !== "true");
  page.classList.toggle("off", !(all.getAttribute("aria-checked") === "true" && site.getAttribute("aria-checked") === "true"));
});

const copy = document.getElementById("copy");
copy.onclick = () => {
  navigator.clipboard.writeText("curl -fsSL https://omareader.com/install | bash").then(() => {
    copy.textContent = "copied"; setTimeout(() => copy.textContent = "copy", 1400);
  }, () => { const r = document.createRange(); r.selectNodeContents(document.getElementById("cmd")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
};
set(root.dataset.theme);
