// Early auth redirect — runs synchronously before React hydrates.
// Keeps protected routes from flashing content to unauthenticated users.
(function () {
  var PROTECTED = [
    '/dashboard', '/chat', '/bookings', '/progress', '/journal',
    '/settings', '/notifications', '/assessment', '/report', '/upgrade',
    '/vent', '/groups', '/meditation', '/forum', '/search', '/student',
    '/doctor-dashboard', '/doctor-profile', '/care-path', '/programs', '/developer',
  ];
  var path = window.location.pathname;
  var isProtected = PROTECTED.some(function (p) {
    return path === p || path.startsWith(p + '/');
  });
  if (isProtected) {
    // Check primary key first, then legacy fallbacks
    var token =
      localStorage.getItem('mindguard_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('accessToken');
    if (!token) {
      window.location.replace('/login?redirect=' + encodeURIComponent(path));
    }
  }
})();
