(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});

  function svg(inner, size, extraAttrs) {
    var s = size || 18;
    var attrs = extraAttrs || '';
    return (
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" ' + attrs + '>' + inner + '</svg>'
    );
  }

  Huddle.Icons = {
    filter: function (s) {
      return svg('<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>', s || 15);
    },
    plus: function (s) {
      return svg('<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>', s || 22);
    },
    minus: function (s) {
      return svg('<line x1="5" y1="12" x2="19" y2="12"></line>', s || 16);
    },
    arrowLeft: function (s) {
      return svg('<line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline>', s || 16);
    },
    share: function (s) {
      return svg(
        '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>' +
        '<polyline points="16 6 12 2 8 6"></polyline>' +
        '<line x1="12" y1="2" x2="12" y2="15"></line>',
        s || 17
      );
    },
    moreVertical: function (s) {
      return svg(
        '<circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none"></circle>' +
        '<circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"></circle>' +
        '<circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none"></circle>',
        s || 18
      );
    },
    lock: function (s) {
      return svg(
        '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>' +
        '<path d="M7 11V7a5 5 0 0 1 10 0v4"></path>',
        s || 15
      );
    },
    send: function (s) {
      return svg('<line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>', s || 16);
    },
    edit: function (s) {
      return svg(
        '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>' +
        '<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>',
        s || 15
      );
    },
    logout: function (s) {
      return svg(
        '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>' +
        '<polyline points="16 17 21 12 16 7"></polyline>' +
        '<line x1="21" y1="12" x2="9" y2="12"></line>',
        s || 15
      );
    },
    close: function (s) {
      return svg('<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>', s || 18);
    },
    check: function (s) {
      return svg('<polyline points="20 6 9 17 4 12"></polyline>', s || 15);
    },
    calendar: function (s) {
      return svg(
        '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>' +
        '<line x1="16" y1="2" x2="16" y2="6"></line>' +
        '<line x1="8" y1="2" x2="8" y2="6"></line>' +
        '<line x1="3" y1="10" x2="21" y2="10"></line>',
        s || 14
      );
    },
    mapPin: function (s) {
      return svg(
        '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>' +
        '<circle cx="12" cy="10" r="3"></circle>',
        s || 14
      );
    },
    alert: function (s) {
      return svg(
        '<circle cx="12" cy="12" r="10"></circle>' +
        '<line x1="12" y1="8" x2="12" y2="12"></line>' +
        '<line x1="12" y1="16" x2="12.01" y2="16"></line>',
        s || 16
      );
    },
    star: function (s) {
      return (
        '<svg width="' + (s || 9) + '" height="' + (s || 9) + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>' +
        '</svg>'
      );
    },
    google: function () {
      return (
        '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>' +
        '<path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.26 0-6.02-2.2-7-5.16H1.01v3.14C3.05 21.2 7.21 24 12 24z"/>' +
        '<path fill="#FBBC05" d="M5 14.01c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.15H1.01C.37 7.43 0 8.87 0 10.35s.37 2.92 1.01 4.2l3.99-3.09z"/>' +
        '<path fill="#EA4335" d="M12 4.75c1.79 0 3.4.62 4.67 1.82l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.01 6.85l3.99 3.1c.98-2.96 3.74-5.2 7-5.2z"/>' +
        '</svg>'
      );
    },
    brandEmblem: function () {
      return (
        '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<circle cx="8.6" cy="12" r="6.4" fill="#FFFFFF" stroke="#101C28" stroke-width="2"/>' +
        '<circle cx="15.4" cy="12" r="6.4" fill="#FFE156" stroke="#101C28" stroke-width="2"/>' +
        '</svg>'
      );
    },
    emptyIllustration: function () {
      return (
        '<svg width="116" height="84" viewBox="0 0 116 84" fill="none" aria-hidden="true">' +
        '<rect x="14" y="14" width="88" height="56" rx="14" fill="#EFF6FB" stroke="#D1DFEA" stroke-width="1.5"/>' +
        '<circle cx="52" cy="40" r="14" fill="#FFE156" stroke="#101C28" stroke-width="1.75"/>' +
        '<line x1="62" y1="50" x2="72" y2="60" stroke="#101C28" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="84" cy="28" r="4" fill="#C8FCE3" stroke="#101C28" stroke-width="1.4"/>' +
        '</svg>'
      );
    }
  };
})(window);
