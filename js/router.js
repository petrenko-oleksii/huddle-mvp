(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var onChangeCb = null;

  function parseHash(hashStr) {
    var raw = (hashStr || '#/feed').replace(/^#/, '');
    if (!raw || raw === '/') return { name: 'feed', params: {} };

    var parts = raw.split('/').filter(Boolean);
    if (parts[0] === 'feed') return { name: 'feed', params: {} };
    if (parts[0] === 'activity' && parts[1]) return { name: 'detail', params: { id: parts[1] } };
    if (parts[0] === 'new') return { name: 'form', params: { mode: 'create' } };
    if (parts[0] === 'edit' && parts[1]) return { name: 'form', params: { mode: 'edit', id: parts[1] } };
    if (parts[0] === 'profile') return { name: 'profile', params: {} };
    return { name: 'feed', params: {} };
  }

  Huddle.Router = {
    init: function (cb) {
      onChangeCb = cb;
      if (!global.location.hash) {
        global.location.replace('#/feed');
      }
      global.addEventListener('hashchange', function () {
        if (onChangeCb) onChangeCb(parseHash(global.location.hash));
      });
    },

    current: function () {
      return parseHash(global.location.hash);
    },

    navigate: function (hash) {
      var target = hash.charAt(0) === '#' ? hash : '#' + hash;
      if (global.location.hash === target) {
        if (onChangeCb) onChangeCb(parseHash(target));
      } else {
        global.location.hash = target;
      }
      global.scrollTo({ top: 0, behavior: 'auto' });
    }
  };
})(window);
