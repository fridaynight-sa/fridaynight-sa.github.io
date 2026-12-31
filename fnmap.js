/* «خريطتي» (leonida/): the owner's private map. Its card shows only on a phone where the owner's Google account
   signed in (fn-map, set by the home page after the database rules confirmed the account). It stays without internet
   and without signing in again; signing out, or signing in with another account, takes the card, the key and the
   saved copy off the phone. */
(function () {
  "use strict";
  const root = new URL(".", document.currentScript.src).href, KEY = "fn-map";
  const has = () => { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } };
  function paint() {
    const old = document.getElementById("mymap");
    if (!has()) { if (old) old.remove(); return; }
    if (old) return;
    const at = document.querySelector("a.tv.mind") || document.getElementById("sync"); if (!at) return;
    const a = document.createElement("a");
    a.id = "mymap"; a.href = root + "leonida/";
    if (at.id === "sync") { a.className = "card"; a.style.cssText = "display:block;text-decoration:none;color:inherit;font-weight:800"; a.textContent = "🗺️ خريطتي ←"; at.before(a); }
    else { a.className = "tv"; a.innerHTML = '<span class="ic" style="font-size:34px;display:grid;place-items:center">🗺️</span><div><h3>خريطتي</h3><p>تطلع لك أنت بس.</p></div><span class="arrow">←</span>'; at.after(a); }
  }
  function forget() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    try { indexedDB.deleteDatabase("leonida-key"); } catch (e) {}
    if (self.caches) caches.keys().then(ks => ks.filter(k => k.startsWith("leonida-")).forEach(k => caches.delete(k))).catch(() => {});
    paint();
  }
  self.FNMap = { paint, forget, allow() { try { localStorage.setItem(KEY, "1"); } catch (e) {} paint(); } };
  paint();
})();
