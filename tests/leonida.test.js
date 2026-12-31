// خريطتي: only the owner's account sees the card and gets the code; it opens again with no sign-in; signing out removes it.
// The real bundle can't be opened here, so the test makes a small one with its own code.
// LEO_CODE=<code>: use the real bundle, service worker on, and also open it with the internet cut (OUT=folder for pictures).
const H = require('./h.js'), crypto = require('crypto');
const REAL = process.env.LEO_CODE, CODE = REAL || 'testcode234';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); };
const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), ci = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(CODE, salt, 600000, 32, 'sha256'), iv);
const FAKE = Buffer.concat([salt, iv, ci.update(JSON.stringify({ title: 'x', css: '', html: '<canvas id="map"></canvas>', js: 'window.OPENED=1' })), ci.final(), ci.getAuthTag()]);
const LIB = `self.firebase={apps:[],initializeApp(c){firebase.apps.push(c);return c},app(){return firebase.apps[0]}};
(()=>{const cb=[],u=()=>{const n=localStorage.getItem('t-user');return n?{uid:n,displayName:n,email:n+'@x',isAnonymous:false,getIdToken:async()=>n}:null};
firebase.auth=()=>({onAuthStateChanged(f){cb.push(f);setTimeout(()=>f(u()),0);return()=>{}},async signOut(){localStorage.removeItem('t-user');cb.forEach(f=>f(null))}})})()`;
(async () => {
  const b = await H.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: REAL ? 'allow' : 'block' });
  let slot = null, cut = false, libs = 0;
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (cut) return r.abort();
    if (/firebase-app-compat/.test(u)) { libs++; return r.fulfill({ body: LIB, contentType: 'application/javascript' }); }
    if (/firebase-[a-z-]+-compat/.test(u)) return r.fulfill({ body: '', contentType: 'application/javascript' });
    if (/firebasedatabase\.app/.test(u)) {
      const who = new URL(u).searchParams.get('auth'), json = (v, s) => r.fulfill({ status: s || 200, body: JSON.stringify(v), contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' } });
      if (/devname\/|stats\/month/.test(u) && who) {
        if (who !== 'owner') return json({ error: 'Permission denied' }, 401);
        if (/devname\//.test(u)) { if (r.request().method() === 'PUT') slot = JSON.parse(r.request().postData()); return json(slot); }
      }
      return json(null);
    }
    if (!REAL && /bundle\.enc/.test(u)) return r.fulfill({ body: FAKE, contentType: 'application/octet-stream' });
    return u.startsWith('http://127.0.0.1') ? r.continue() : r.abort();
  });
  const pg = await ctx.newPage(); pg.setDefaultTimeout(8000); pg.on('pageerror', e => errs.push(e.message));
  const as = async n => { await pg.goto(H.BASE); await pg.evaluate(n => n ? localStorage.setItem('t-user', n) : localStorage.removeItem('t-user'), n); await pg.goto(H.BASE + '?' + Math.random()); await H.wait(1200); };
  const card = () => pg.locator('#mymap').count(), shut = async () => { await pg.goto(H.BASE + 'leonida/'); await pg.waitForFunction(() => /خاصة/.test(document.getElementById('msg').textContent)); return !await pg.isVisible('#f') && !await pg.evaluate(() => !!window.BUNDLE); };
  await as(null); ok(!await card(), 'no sign-in: no card'); ok(await shut(), 'no sign-in: the page stays shut');
  await as('other'); ok(!await card(), 'another account: no card'); ok(await shut(), 'another account: the page stays shut');
  await as('owner'); ok(await card() === 1, 'the owner sees the card');
  if (process.env.OUT) { await pg.locator('#mymap').scrollIntoViewIfNeeded(); await pg.screenshot({ path: process.env.OUT + '/card.png' }); }
  await pg.click('#mymap'); await pg.waitForSelector('#f:not([hidden])');
  await pg.fill('#pw', 'wrong'); await pg.click('#f button'); await pg.waitForFunction(() => /غلط/.test(document.getElementById('msg').textContent)); ok(slot === null, 'a wrong code is refused and not saved');
  await pg.fill('#pw', ' ' + CODE.toUpperCase() + ' '); await pg.click('#f button'); await pg.waitForSelector('canvas#map'); ok(slot === CODE, 'the right code opens it and is saved in the account');
  if (REAL) { await pg.waitForFunction(() => typeof offline !== 'undefined' && offline, null, { timeout: 60000 }); ok(true, 'saved for no internet');
    const saved = () => pg.evaluate(async () => (await (await caches.open(PHCACHE)).keys()).length === PH.sizes.length); let full = false;
    for (let i = 0; i < 120 && !(full = await saved()); i++) await H.wait(500);
    ok(full, 'the pictures are saved too'); }
  const before = libs; await pg.goto(H.BASE + 'leonida/'); await pg.waitForSelector('canvas#map'); ok(libs === before, 'opens again without asking the account');
  await pg.goto(H.BASE + 'mind/'); ok(await card() === 1, 'the card is in Mind Games too');
  if (process.env.OUT) { await pg.locator('#mymap').scrollIntoViewIfNeeded(); await pg.screenshot({ path: process.env.OUT + '/mind.png' }); }
  if (REAL) {
    await pg.waitForFunction(() => MindSync.offline === 'ready', null, { timeout: 20000 });
    cut = true; await ctx.setOffline(true); if (process.env.CUT) process.kill(+process.env.CUT);
    await pg.goto(H.BASE).catch(() => {}); await H.wait(1500); ok(/mind/.test(pg.url()) && await card() === 1, 'no internet: the site opens with the card ' + pg.url());
    await pg.click('#mymap'); await pg.waitForFunction(() => typeof offline !== 'undefined' && offline && packs.length === BUNDLE.sizes.length); await H.wait(1200);
    ok(await pg.evaluate(() => places.length > 11000 && icons.naturalWidth > 0), 'no internet: the map opens whole');
    const bad = await pg.evaluate(async () => { let bad = 0; for (let n = 0; n < PH.pics.length; n += 97) await picture(n).then(b => createImageBitmap(new Blob([b]))).catch(() => bad++); return bad; });
    ok(bad === 0, 'no internet: pictures from every pack open');
    await pg.evaluate(() => { const p = places.find(p => p.name === 'Safe - Casa Guardia'); go(p.x, p.y, 1); openPlace(p); }); await pg.waitForSelector('.shots .on'); ok(/1965/.test(await pg.innerText('.code')), 'no internet: a place shows its picture and code');
    if (process.env.OUT) await pg.screenshot({ path: process.env.OUT + '/place.png' });
    await pg.evaluate(() => { closeSheet(); go(1500, 800, 1.2); }); await H.wait(1200); if (process.env.OUT) await pg.screenshot({ path: process.env.OUT + '/off.png' });
  } else {
    // signed in again on a new phone: the code comes from the account
    await pg.evaluate(() => FNMap.forget()); await H.wait(300); await pg.goto(H.BASE + 'leonida/'); await pg.waitForSelector('canvas#map'); ok(true, 'a new phone: the account is enough');
    await as('owner'); await pg.click('[data-g=out]'); await H.wait(600); ok(!await card(), 'signing out removes the card'); ok(await shut(), 'signing out shuts the page');
    await as('owner'); await pg.goto(H.BASE + 'leonida/'); await pg.waitForSelector('canvas#map'); await as('other'); ok(!await card(), 'changing to another account removes the card'); ok(await shut(), 'changing to another account shuts the page');
  }
  console.log('errors', errs); await b.close();
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
