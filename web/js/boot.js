// Runs before the first paint, so the page never flashes the wrong sky.
(function () {
  var r = document.documentElement, get = function (k, d) { try { return localStorage.getItem('sajilo.' + k) || d; } catch (e) { return d; } };
  var sky = get('sky', 'sun'), hour = new Date().getHours();
  r.dataset.sky = sky === 'night' || (sky === 'sun' && (hour >= 18 || hour < 6)) ? 'night' : 'day';
  r.dataset.motion = get('motion', 'on'); r.dataset.peg = get('peg', 'on');
  try { if (sessionStorage.seen) r.classList.add('seen'); sessionStorage.seen = 1; } catch (e) { /* private window */ }
})();
