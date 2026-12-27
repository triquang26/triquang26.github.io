"use strict";
(async () => {
const root = document.documentElement, bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
window.addEventListener("hashchange", () => location.reload());
const word = decodeURIComponent(location.hash.slice(1)).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
if (!word || navigator.webdriver || !window.crypto?.subtle) { root.classList.remove("wait"); return; }
try {
  const load = async f => { const r = await fetch(f); if (!r.ok) throw Error(r.status); return new Uint8Array(await r.arrayBuffer()); };
  const open = (key, s) => crypto.subtle.decrypt({name: "AES-GCM", iv: s.subarray(0, 12)}, key, s.subarray(12));
  const lock = await (await fetch("/lock.json", {cache: "no-cache"})).json();
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(word), "PBKDF2", false, ["deriveKey"]);
  const first = await crypto.subtle.deriveKey({name: "PBKDF2", hash: "SHA-256", salt: bytes(lock.salt), iterations: lock.rounds}, base, {name: "AES-GCM", length: 256}, false, ["decrypt"]);
  const key = await crypto.subtle.importKey("raw", await open(first, bytes(lock.sealed)), "AES-GCM", false, ["decrypt"]);
  const book = JSON.parse(new TextDecoder().decode(await open(key, new Uint8Array(await (await fetch("/p/index.bin", {cache: "no-cache"})).arrayBuffer()))));
  document.head.querySelector("style").textContent = book.style;
  document.head.append(Object.assign(document.createElement("link"), {rel: "stylesheet", href: book.font}));
  document.title = book.title; document.body.innerHTML = book.body; root.classList.remove("wait");
  const kept = {}, blob = f => kept[f] ??= load("/p/" + book.files[f][0]).then(d => open(key, d)).then(d => URL.createObjectURL(new Blob([d], {type: book.files[f][1]})));
  for (const at of ["poster", "src", "href"]) for (const e of document.querySelectorAll(`[data-${at}]`))
    blob(e.dataset[at]).then(u => { e[at] = u; if (at === "href") e.target = "_blank"; if (e.tagName === "VIDEO" && at === "src") e.play().catch(() => {}); }).catch(() => {});
  for (const a of document.querySelectorAll('a[href^="#"]'))
    a.onclick = ev => { ev.preventDefault(); document.getElementById(a.getAttribute("href").slice(1))?.scrollIntoView({behavior: "smooth"}); };
} catch { root.classList.remove("wait"); }
})();
