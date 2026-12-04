// Shared tracking helper: saves "make" and "print" events for each game.
// Usage: <script src="tracking.js" data-game="bingo"></script>
// Then call trackGame('make', { ...optional details }) after cards are created.
// Prints are tracked automatically (print buttons, Ctrl+P, browser menu).
(function () {
  var script = document.currentScript;
  var game = script && script.dataset.game;

  function getVisitorId() {
    try {
      var id = localStorage.getItem('pyc_visitor_id');
      if (!id) {
        id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(36).slice(2, 12));
        localStorage.setItem('pyc_visitor_id', id);
      }
      return id;
    } catch (e) {
      return null;
    }
  }

  function send(action, details) {
    if (!game) return;
    try {
      fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: game, action: action, details: details || null, visitorId: getVisitorId() }),
        keepalive: true
      }).catch(function () {});
    } catch (e) { /* never break the game because of tracking */ }
  }

  var lastPrint = 0;
  window.addEventListener('beforeprint', function () {
    var now = Date.now();
    if (now - lastPrint < 2000) return; // avoid double counting a single print
    lastPrint = now;
    send('print');
  });

  window.trackGame = send;
  window.getVisitorId = getVisitorId;
})();
