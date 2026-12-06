self.FIREBASE_CONFIG = { databaseURL: "https://fridaynight-3b0e9-default-rtdb.europe-west1.firebasedatabase.app", projectId: "fridaynight-3b0e9", apiKey: "AIzaSyD8sxoZgf0e5DTL8X-ntKnXBt9hS2wEhk8", authDomain: "fridaynight-3b0e9.firebaseapp.com" };

// App Check: only this site may use the database (a copy of the site elsewhere gets refused).
// The reCAPTCHA v3 SITE key goes here (it is public, not a secret). Empty = off.
self.FN_APPCHECK_KEY = "";
(function () {
  const F = self.firebase, KEY = self.FN_APPCHECK_KEY;
  if (!F || !F.initializeApp || !KEY) return;
  const init = F.initializeApp;
  // the default app is started once (by whoever comes first) with App Check on; a second start gets the same app
  F.initializeApp = function (cfg, name) {
    if ((!name || name === "[DEFAULT]") && F.apps && F.apps.length) return F.app();
    const app = init.apply(this, arguments);
    try { if (F.appCheck && (!name || name === "[DEFAULT]")) F.appCheck(app).activate(KEY, true); } catch (e) { console.error(e); }
    return app;
  };
  // the pages that talk to the database by plain web requests (counter, 🔔, owner page) send the App Check token too
  const DBU = ((self.FIREBASE_CONFIG || {}).databaseURL || "").replace(/\/$/, ""), plain = self.fetch;
  if (!DBU || !plain) return;
  self.fetch = function (u, o) {
    const url = typeof u === "string" ? u : u && u.url;
    if (!url || url.indexOf(DBU) !== 0 || !F.appCheck) return plain.apply(self, arguments);
    try { if (!F.apps.length) F.initializeApp(self.FIREBASE_CONFIG); } catch (e) {}
    return F.appCheck().getToken(false).then(t => {
      const opt = Object.assign({}, o); opt.headers = Object.assign({}, o && o.headers, { "X-Firebase-AppCheck": t.token });
      return plain.call(self, u, opt);
    }, () => plain.call(self, u, o));
  };
})();
