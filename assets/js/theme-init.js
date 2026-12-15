/* Applies the saved day/night choice before first paint (kept as a file so the CSP can forbid inline scripts). */
(function () {
  // Fallback until "Enforce HTTPS" is on in GitHub Pages: never serve the live domain over plain http.
  if (location.protocol === 'http:' && /(^|\.)elite-resto\.com$/.test(location.hostname)) {
    location.replace('https://elite-resto.com' + location.pathname + location.search + location.hash);
    return;
  }
  var t = null;
  try { t = localStorage.getItem('elite-theme'); } catch (e) {}
  var r = document.documentElement;
  if (t === 'light' || t === 'dark') r.setAttribute('data-theme', t);
  var light = t ? t === 'light' : window.matchMedia('(prefers-color-scheme: light)').matches;
  if (light) r.classList.add('is-light');
})();
