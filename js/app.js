(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var filters = {
    categories: [],
    datePreset: null,
    customDate: '',
    sizes: []
  };
  var profileTab = 'created';
  var bannerDismissed = false;

  function renderCurrentRoute() {
    var appEl = document.getElementById('app');
    if (!appEl) return;

    var route = Huddle.Router.current();
    var viewResult = null;

    if (route.name === 'feed') {
      viewResult = Huddle.Views.Feed.render(
        filters,
        function (nextFilters) {
          filters = nextFilters;
          renderCurrentRoute();
        },
        { bannerDismissed: bannerDismissed }
      );
    } else if (route.name === 'detail') {
      viewResult = Huddle.Views.Detail.render(route.params.id, renderCurrentRoute);
    } else if (route.name === 'form') {
      viewResult = Huddle.Views.Form.render(route.params.mode, route.params.id);
    } else if (route.name === 'profile') {
      viewResult = Huddle.Views.Profile.render(
        profileTab,
        function (nextTab) {
          profileTab = nextTab;
        },
        renderCurrentRoute
      );
    }

    if (viewResult) {
      appEl.innerHTML = viewResult.html;
      if (viewResult.bind) viewResult.bind(appEl);
    }
  }

  function executePendingAction(pending) {
    if (!pending) {
      renderCurrentRoute();
      return;
    }
    if (pending.type === 'create') {
      Huddle.Router.navigate('#/new');
      return;
    }
    if (pending.type === 'profile') {
      Huddle.Router.navigate('#/profile');
      return;
    }
    if (pending.type === 'view-participants' && pending.actId) {
      renderCurrentRoute();
      Huddle.Modals.openParticipantsSheet(pending.actId);
      return;
    }
    if (pending.type === 'join' && pending.actId) {
      var res = Huddle.Store.joinActivity(pending.actId);
      if (res.ok) Huddle.UI.showToast('Ти в команді! Обговорення відкрито');
      else Huddle.UI.showToast(res.error);
      renderCurrentRoute();
      return;
    }
    renderCurrentRoute();
  }

  function bindGlobalClicks() {
    var appEl = document.getElementById('app');
    if (!appEl) return;

    appEl.addEventListener('click', function (e) {
      var actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;

      var action = actionEl.getAttribute('data-action');

      if (action === 'back') {
        Huddle.Router.navigate(actionEl.getAttribute('data-fallback') || '#/feed');
        return;
      }

      if (action === 'dismiss-banner') {
        bannerDismissed = true;
        renderCurrentRoute();
        return;
      }

      if (action === 'go-profile') {
        Huddle.Router.navigate('#/profile');
        return;
      }

      if (action === 'go-create') {
        if (!Huddle.Store.getCurrentUser()) {
          Huddle.Modals.openAuthModal({ type: 'create' });
        } else {
          Huddle.Router.navigate('#/new');
        }
        return;
      }

      if (action === 'go-edit') {
        e.stopPropagation();
        var editId = actionEl.getAttribute('data-id');
        if (editId) Huddle.Router.navigate('#/edit/' + editId);
        return;
      }

      if (action === 'open-auth') {
        Huddle.Modals.openAuthModal(null);
        return;
      }

      if (action === 'open-filters') {
        Huddle.Modals.openFilterSheet(filters, function (nextFilters) {
          filters = nextFilters;
          renderCurrentRoute();
        });
        return;
      }

      if (action === 'reset-filters') {
        filters = { categories: [], datePreset: null, customDate: '', sizes: [] };
        renderCurrentRoute();
        return;
      }

      if (action === 'open-activity') {
        if (e.target.closest('button, a')) return;
        var actId = actionEl.getAttribute('data-id');
        if (actId) Huddle.Router.navigate('#/activity/' + actId);
        return;
      }

      if (action === 'share-activity') {
        e.stopPropagation();
        var shareId = actionEl.getAttribute('data-id');
        if (shareId) Huddle.UI.copyShareLink(shareId);
      }
    });

    appEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('[data-action="open-activity"]');
      if (card && e.target === card) {
        e.preventDefault();
        var actId = card.getAttribute('data-id');
        if (actId) Huddle.Router.navigate('#/activity/' + actId);
      }
    });
  }

  Huddle.App = {
    executePendingAction: executePendingAction,
    setProfileTab: function (tab) { profileTab = tab; },
    resetUiFlags: function () { bannerDismissed = false; }
  };

  document.addEventListener('DOMContentLoaded', function () {
    Huddle.Store.init();
    bindGlobalClicks();
    Huddle.Router.init(renderCurrentRoute);
    renderCurrentRoute();
  });
})(window);
