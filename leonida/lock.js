/* The owner's private map. The page, places and icons are in bundle.enc: 16 bytes salt, 12 bytes iv, then AES-GCM.
   The code that opens it is not in this repository: it is in the database under the owner's account, in a slot of
   devname/ (only the owner's account may read or write there). First time on a phone: the account signed in on the
   home page gets the code, and the key made from it stays on the phone, in a form scripts can use but not read. After
   that there is no sign-in and no internet needed. fnmap.js takes the key off when the owner signs out. */
"use strict";
{
  const $ = id => document.getElementById(id), SLOT = "devname/leonidamapkey000", LIB = "https://www.gstatic.com/firebasejs/10.12.2/firebase-";
  const db = () => new Promise((ok, no) => { const r = indexedDB.open("leonida-key", 1); r.onupgradeneeded = () => r.result.createObjectStore("k"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const store = (mode, fn) => db().then(d => new Promise((ok, no) => { const q = fn(d.transaction("k", mode).objectStore("k")); q.onsuccess = () => { ok(q.result); d.close(); }; q.onerror = () => { no(q.error); d.close(); }; }));
  const bundle = fetch("bundle.enc").then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  bundle.catch(() => {});
  const say = (t, home) => { $("lock").hidden = false; $("msg").textContent = t; $("home").hidden = !home; };
  const script = src => new Promise((ok, no) => document.head.append(Object.assign(document.createElement("script"), { src, onload: ok, onerror: no })));
  async function unlock(code) {   // fails when the code is wrong
    const b = await bundle, raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: b.slice(0, 16), iterations: 600000 }, raw, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return [key, await read(key)];
  }
  async function read(key) {
    const b = await bundle;
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(16, 28) }, key, b.slice(28))));
  }
  function show(o) {
    window.BUNDLE = o;
    window.shellSaved = "serviceWorker" in navigator ? navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => true, () => false) : Promise.resolve(false);
    document.querySelectorAll("style").forEach(s => s.remove());
    document.head.append(Object.assign(document.createElement("style"), { textContent: o.css }));
    document.title = o.title;
    document.body.innerHTML = o.html;
    document.body.append(Object.assign(document.createElement("script"), { textContent: o.js }));
  }
  async function keep(code) {
    const [key, o] = await unlock(code);
    await store("readwrite", s => s.put(key, "key")).catch(() => {});
    try { localStorage.setItem("fn-map", "1"); } catch (e) {}
    show(o);
  }
  async function account() {
    const PRIVATE = "هذي الصفحة خاصة.";
    try { await script(LIB + "app-compat.js"); await script(LIB + "auth-compat.js"); await script(LIB + "app-check-compat.js").catch(() => {}); await script("../firebase-config.js"); }
    catch (e) { return say("أول مرة تحتاج نت. تأكد من الاتصال وافتحها مرة ثانية.", true); }
    const C = self.FIREBASE_CONFIG;
    if (!firebase.apps.length) firebase.initializeApp(C);
    const user = await new Promise(ok => { const off = firebase.auth().onAuthStateChanged(u => { off(); ok(u); }); });
    if (!user || user.isAnonymous) return say(PRIVATE, true);
    const url = async () => C.databaseURL.replace(/\/$/, "") + "/" + SLOT + ".json?auth=" + encodeURIComponent(await user.getIdToken());
    const r = await fetch(await url());
    if (r.status === 401 || r.status === 403) return say(PRIVATE, true);
    if (!r.ok) throw new Error(r.status);
    const code = await r.json();
    if (code) try { return await keep(code); } catch (e) { await bundle; }   // an old code: ask for the new one
    say("الصق رمز الخريطة. مرة وحدة بس، وينحفظ في حسابك.", true); $("f").hidden = false;
    $("f").onsubmit = async e => {
      e.preventDefault();
      const btn = $("f").querySelector("button"), c = $("pw").value.toLowerCase().replace(/[^a-z0-9]/g, "");
      btn.disabled = true; say("لحظة…");
      try { await bundle; } catch (x) { btn.disabled = false; return say("ما قدرت أحمّل الخريطة. تأكد من النت وحدّث الصفحة."); }
      try { await unlock(c); } catch (x) { btn.disabled = false; return say("الرمز غلط. انسخه كامل وجرّب مرة ثانية."); }
      const w = await fetch(await url(), { method: "PUT", body: JSON.stringify(c) }).catch(() => null);
      if (!w || !w.ok) { btn.disabled = false; return say("الرمز صحيح بس ما انحفظ في حسابك. جرّب مرة ثانية."); }
      await keep(c);
    };
  }
  store("readonly", s => s.get("key")).catch(() => null)
    .then(async k => { if (k) try { return show(await read(k)); } catch (e) { await bundle; } return account(); })
    .catch(() => say("ما قدرت أفتحها. تأكد من النت وحدّث الصفحة.", true));
}
