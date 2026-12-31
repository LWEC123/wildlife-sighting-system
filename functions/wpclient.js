// Talks to the "LWEC helper" snippet on the college website (wordpress/lwec-helper.php).
//
// No shared password: each call carries a Google-signed identity token of this Cloud Function's
// service account (from the metadata server). The snippet checks Google's signature, the audience
// (the website address) and that the token belongs to the lwec-field-logbook service account.

const WEBSITE = 'https://limpopowildlifeecocollege.com';
const META = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?format=full&audience=';

// The website's host sometimes answers a call with a "checking your browser" web page (status 200) in
// place of the helper's data. Ask again after a short wait. Never repeat 'reset': it sends an email.
const AGAIN = { health: true, account: true, 'verify-link': true, 'free-courses': true }, WAITS = [4000, 12000];

let cached = { token: null, until: 0 };
async function idToken(fetchFn) {
  if (cached.token && Date.now() < cached.until) return cached.token;
  const r = await fetchFn(META + encodeURIComponent(WEBSITE), { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('no identity token (' + r.status + ')');
  cached = { token: (await r.text()).trim(), until: Date.now() + 45 * 60000 };
  return cached.token;
}

function makeWp(fetchFn, sleep) {
  fetchFn = fetchFn || fetch;
  sleep = sleep || (t => new Promise(r => setTimeout(r, t)));
  return async function wp(action, body, turn = 0) {
    if (!/^[a-z-]+$/.test(action)) throw new Error('bad action');
    const token = await idToken(fetchFn);
    // ?rest_route= works whatever the permalink settings are.
    const r = await fetchFn(WEBSITE + '/?rest_route=/lwec/v1/' + action, {
      method: 'POST', signal: AbortSignal.timeout(30000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'X-LWEC-Token': token, 'User-Agent': 'LWEC-portal/1.0' },
      body: JSON.stringify(body || {})
    });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
    if (r.ok && !json) {
      console.log('website sent a web page, not data', action, 'try ' + (turn + 1), text.length + ' characters', (/<title[^>]*>([^<]{0,80})/i.exec(text) || [])[1] || 'no title');
      if (AGAIN[action] && turn < WAITS.length) { await sleep(WAITS[turn]); return wp(action, body, turn + 1); }
      throw Object.assign(new Error('website sent a web page, not data'), { blocked: true });
    }
    if (!r.ok || !json) throw new Error('website answered ' + r.status + (json && json.code ? ' ' + json.code : ''));
    return json;
  };
}

module.exports = { makeWp, WEBSITE };
