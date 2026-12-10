/* Applies the saved day/night choice before first paint (kept as a file so the CSP can forbid inline scripts). */
(function () {
  var t = null;
  try { t = localStorage.getItem('elite-theme'); } catch (e) {}
  var r = document.documentElement;
  if (t === 'light' || t === 'dark') r.setAttribute('data-theme', t);
  var light = t ? t === 'light' : window.matchMedia('(prefers-color-scheme: light)').matches;
  if (light) r.classList.add('is-light');
})();
