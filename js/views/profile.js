(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var Views = Huddle.Views || (Huddle.Views = {});

  function renderTabsAreaHtml(groups, activeTab) {
    var esc = Huddle.UI.esc;
    var tab = activeTab || 'created';
    var currentList = groups[tab] || groups.created;

    var tabsHtml =
      '<div class="tabs" role="tablist">' +
      '<button type="button" class="tab-btn' + (tab === 'planned' ? ' is-active' : '') + '" data-tab="planned">Беру участь (' + groups.planned.length + ')</button>' +
      '<button type="button" class="tab-btn' + (tab === 'created' ? ' is-active' : '') + '" data-tab="created">Створені (' + groups.created.length + ')</button>' +
      '<button type="button" class="tab-btn' + (tab === 'archive' ? ' is-active' : '') + '" data-tab="archive">Архів (' + groups.archive.length + ')</button>' +
      '</div>';

    var createBtnHtml = tab === 'created'
      ? '<button type="button" class="btn btn-secondary btn-block" data-action="go-create">+ Створити активність</button>'
      : '';

    var cardsHtml = currentList.length > 0
      ? currentList.map(function (act) {
          var st = Huddle.Store.getActivityStatus(act);
          var actionsHtml = '';
          if (tab === 'created') {
            if (st === 'finished') {
              actionsHtml = '<button type="button" class="btn btn-primary btn-block" data-prof-summary="' + esc(act.id) + '">Як пройшло?</button>';
            } else {
              actionsHtml =
                '<button type="button" class="btn btn-sm btn-secondary" style="flex:1;" data-action="go-edit" data-id="' + esc(act.id) + '">Редагувати</button>' +
                '<button type="button" class="btn btn-sm btn-danger-soft" style="flex:1;" data-prof-cancel="' + esc(act.id) + '">Скасувати</button>';
            }
          }
          return Huddle.UI.renderActivityCard(act, { actionsHtml: actionsHtml });
        }).join('')
      : '<section class="empty-state">' +
        '<p class="t-meta">У цьому розділі поки порожньо.</p>' +
        '</section>';

    return tabsHtml + createBtnHtml + '<div style="display:flex;flex-direction:column;gap:12px;">' + cardsHtml + '</div>';
  }

  function render(activeTab, onTabChange, onRefresh) {
    var esc = Huddle.UI.esc;
    var user = Huddle.Store.getCurrentUser();

    if (!user) {
      return {
        html:
          Huddle.UI.renderHeader({ backLabel: 'До стрічки', backFallback: '#/feed' }) +
          '<main class="page-main"><section class="empty-state">' +
          '<h2 class="t-h2">Увійди у свій профіль</h2>' +
          '<p class="t-meta">Тут зберігаються активності, де ти береш участь, та твої створені події.</p>' +
          '<button type="button" class="btn btn-primary" data-prof-login="1">Увійти</button>' +
          '</section></main>',
        bind: function (root) {
          var btn = root.querySelector('[data-prof-login="1"]');
          if (btn) btn.addEventListener('click', function () {
            Huddle.Modals.openAuthModal({ type: 'profile' });
          });
        }
      };
    }

    var logoutBtnHtml =
      '<button type="button" class="btn btn-sm btn-ghost" data-prof-logout="1">' +
      Huddle.Icons.logout(14) +
      '<span>Вийти</span>' +
      '</button>';

    var headerHtml = Huddle.UI.renderHeader({
      backLabel: 'До стрічки',
      backFallback: '#/feed',
      customRightHtml: logoutBtnHtml
    });

    var groups = Huddle.Store.getUserActivities(user.id);
    var currentTab = activeTab || 'created';

    var interestsHtml = (user.interests || []).map(function (cat) {
      var catKey = Huddle.CATEGORIES.indexOf(cat) !== -1 ? cat : 'Інше';
      return '<span class="cat-pill" data-category="' + esc(catKey) + '">' + esc(cat) + '</span>';
    }).join('');

    var html =
      headerHtml +
      '<main class="page-main">' +
      '<div class="profile-layout">' +
      '<div class="profile-sidebar-col">' +
      '<section class="profile-card">' +
      '<div class="profile-top">' +
      Huddle.UI.renderAvatar(user, { size: 'lg' }) +
      '<div class="profile-info">' +
      '<div class="profile-name-row">' +
      '<h1 class="t-h2">' + esc(user.name) + '</h1>' +
      '<button type="button" class="icon-btn" data-prof-edit="1" aria-label="Редагувати профіль">' + Huddle.Icons.edit(15) + '</button>' +
      '</div>' +
      (user.bio ? '<p class="t-meta" style="margin-top:4px;">' + esc(user.bio) + '</p>' : '<p class="t-meta" style="margin-top:4px;">Додай коротке біо про себе</p>') +
      '</div>' +
      '</div>' +
      (interestsHtml ? '<div class="chip-group">' + interestsHtml + '</div>' : '') +
      '</section>' +
      '<div class="profile-utility-row">' +
      '<button type="button" class="btn btn-link-muted" data-prof-reset="1">Скинути демо-дані</button>' +
      '</div>' +
      '</div>' +
      '<div class="profile-main" id="profile-tabs-area">' +
      renderTabsAreaHtml(groups, currentTab) +
      '</div>' +
      '</div>' +
      '</main>';

    return {
      html: html,
      bind: function (root) {
        var logoutBtn = root.querySelector('[data-prof-logout="1"]');
        if (logoutBtn) {
          logoutBtn.addEventListener('click', function () {
            Huddle.Store.logout();
            Huddle.UI.showToast('Ти вийшов з акаунта');
            Huddle.Router.navigate('#/feed');
          });
        }

        var editBtn = root.querySelector('[data-prof-edit="1"]');
        if (editBtn) {
          editBtn.addEventListener('click', function () {
            Huddle.Modals.openEditProfileModal(onRefresh);
          });
        }

        var resetBtn = root.querySelector('[data-prof-reset="1"]');
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            Huddle.Store.resetDemoData();
            Huddle.App.resetUiFlags();
            Huddle.UI.showToast('Демо-дані відновлено до стартового стану');
            Huddle.Router.navigate('#/feed');
          });
        }

        function bindTabsArea() {
          var area = root.querySelector('#profile-tabs-area');
          if (!area) return;

          area.querySelectorAll('[data-tab]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              currentTab = btn.getAttribute('data-tab');
              onTabChange(currentTab);
              area.innerHTML = renderTabsAreaHtml(Huddle.Store.getUserActivities(user.id), currentTab);
              bindTabsArea();
            });
          });

          area.querySelectorAll('[data-prof-cancel]').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
              e.stopPropagation();
              Huddle.Modals.openCancelModal(btn.getAttribute('data-prof-cancel'), onRefresh);
            });
          });

          area.querySelectorAll('[data-prof-summary]').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
              e.stopPropagation();
              Huddle.Modals.openSummarySheet(btn.getAttribute('data-prof-summary'), function () {
                currentTab = 'archive';
                onTabChange('archive');
                onRefresh();
              });
            });
          });
        }

        bindTabsArea();
      }
    };
  }

  Views.Profile = { render: render };
})(window);
