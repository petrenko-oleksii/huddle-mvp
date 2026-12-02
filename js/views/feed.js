(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var Views = Huddle.Views || (Huddle.Views = {});

  var DATE_PRESETS = [
    { key: 'today', label: 'Сьогодні' },
    { key: 'tomorrow', label: 'Завтра' },
    { key: 'weekend', label: 'Вихідні' }
  ];

  var SIZE_OPTIONS = [
    { key: 'small', label: 'Мала (2–4)' },
    { key: 'medium', label: 'Середня (5–8)' },
    { key: 'large', label: 'Велика (9+)' }
  ];

  function countActiveFilters(f) {
    var c = (f.categories ? f.categories.length : 0) + (f.sizes ? f.sizes.length : 0);
    if (f.datePreset || f.customDate) c += 1;
    return c;
  }

  function renderFilterControlsHtml(filters) {
    var esc = Huddle.UI.esc;
    var catChips = Huddle.CATEGORIES.map(function (cat) {
      var active = filters.categories.indexOf(cat) !== -1;
      return (
        '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-f-cat="' + esc(cat) + '">' +
        (active ? Huddle.Icons.check(13) : '') + esc(cat) +
        '</button>'
      );
    }).join('');

    var dateChips = DATE_PRESETS.map(function (d) {
      var active = !filters.customDate && filters.datePreset === d.key;
      return (
        '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-f-date="' + d.key + '">' +
        (active ? Huddle.Icons.check(13) : '') + esc(d.label) +
        '</button>'
      );
    }).join('');

    var sizeChips = SIZE_OPTIONS.map(function (s) {
      var active = filters.sizes.indexOf(s.key) !== -1;
      return (
        '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-f-size="' + s.key + '">' +
        (active ? Huddle.Icons.check(13) : '') + esc(s.label) +
        '</button>'
      );
    }).join('');

    return (
      '<div class="field">' +
      '<span class="t-caption" style="text-transform:uppercase;letter-spacing:0.04em;">Тип активності</span>' +
      '<div class="chip-group">' + catChips + '</div>' +
      '</div>' +
      '<div class="field">' +
      '<span class="t-caption" style="text-transform:uppercase;letter-spacing:0.04em;">Дата</span>' +
      '<div class="chip-group">' + dateChips + '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;">' +
      '<input type="date" class="input" style="height:38px;font-size:13px;" data-f-custom-date="1" value="' + esc(filters.customDate || '') + '" aria-label="Обрати дату" />' +
      (filters.customDate ? '<button type="button" class="btn btn-sm btn-ghost" data-f-clear-date="1">×</button>' : '') +
      '</div>' +
      '</div>' +
      '<div class="field">' +
      '<span class="t-caption" style="text-transform:uppercase;letter-spacing:0.04em;">Розмір компанії</span>' +
      '<div class="chip-group">' + sizeChips + '</div>' +
      '</div>'
    );
  }

  function bindFilterControls(container, filters, onChange) {
    container.querySelectorAll('[data-f-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-f-cat');
        var idx = filters.categories.indexOf(cat);
        if (idx === -1) filters.categories.push(cat);
        else filters.categories.splice(idx, 1);
        onChange();
      });
    });

    container.querySelectorAll('[data-f-date]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-f-date');
        filters.customDate = '';
        filters.datePreset = filters.datePreset === key ? null : key;
        onChange();
      });
    });

    var dateInput = container.querySelector('[data-f-custom-date="1"]');
    if (dateInput) {
      dateInput.addEventListener('change', function () {
        filters.customDate = dateInput.value || '';
        if (filters.customDate) filters.datePreset = null;
        onChange();
      });
    }

    var clearDate = container.querySelector('[data-f-clear-date="1"]');
    if (clearDate) {
      clearDate.addEventListener('click', function () {
        filters.customDate = '';
        onChange();
      });
    }

    container.querySelectorAll('[data-f-size]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-f-size');
        var idx = filters.sizes.indexOf(key);
        if (idx === -1) filters.sizes.push(key);
        else filters.sizes.splice(idx, 1);
        onChange();
      });
    });
  }

  function renderEmptyState(hasActiveFilters, totalActive) {
    if (totalActive === 0) {
      return (
        '<section class="empty-state anim-fade-up">' +
        Huddle.Icons.emptyIllustration() +
        '<h2 class="t-h2">Поки що активностей немає</h2>' +
        '<p class="t-meta" style="max-width:290px;">Запропонуй першу вечірню зустріч на кампусі КПІ — за 1 хвилину з\'явиться картка.</p>' +
        '<div class="empty-actions">' +
        '<button type="button" class="btn btn-primary btn-block" data-action="go-create">+ Створити активність</button>' +
        '</div>' +
        '</section>'
      );
    }

    return (
      '<section class="empty-state anim-fade-up">' +
      Huddle.Icons.emptyIllustration() +
      '<h2 class="t-h2">За цими фільтрами нічого не знайдено</h2>' +
      '<p class="t-meta" style="max-width:290px;">Спробуй прибрати частину фільтрів або створи власну вечірню активність.</p>' +
      '<div class="empty-actions">' +
      (hasActiveFilters ? '<button type="button" class="btn btn-dark btn-block" data-action="reset-filters">Скинути фільтри</button>' : '') +
      '<button type="button" class="btn btn-secondary btn-block" data-action="go-create">+ Створити активність</button>' +
      '</div>' +
      '</section>'
    );
  }

  function pluralActivities(n) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return n + ' активність';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return n + ' активності';
    return n + ' активностей';
  }

  function render(filters, onFiltersChange, options) {
    var opts = options || {};
    var user = Huddle.Store.getCurrentUser();
    var list = Huddle.Store.getFeedActivities(filters);
    var totalActive = Huddle.Store.getTotalActiveFeedCount();
    var activeCount = countActiveFilters(filters);

    var headerHtml = Huddle.UI.renderHeader({ showDesktopCreate: true });
    var countLabel = 'Знайдено ' + pluralActivities(list.length);

    var introBannerHtml = (!user && !opts.bannerDismissed)
      ? '<section class="intro-banner" aria-label="Про сервіс">' +
        '<button type="button" class="intro-banner-close" data-action="dismiss-banner" aria-label="Сховати опис">' +
        Huddle.Icons.close(15) +
        '</button>' +
        '<p class="intro-banner-title">Пошук, створення та участь у локальних активностях</p>' +
        '<p class="intro-banner-desc">Настілки, прогулянки, спорт і кіно на кампусі КПІ. Дивись умови зустрічі, долучайся в 1 клік або збирай свою групу.</p>' +
        '</section>'
      : '';

    var filterBtnHtml =
      '<button type="button" class="btn btn-sm btn-ghost mobile-only" data-action="open-filters">' +
      Huddle.Icons.filter(14) +
      '<span>Фільтри</span>' +
      (activeCount > 0 ? '<span class="filter-badge-count">' + activeCount + '</span>' : '') +
      '</button>';

    var sidebarHtml =
      '<aside class="desktop-sidebar" aria-label="Фільтри">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;">' +
      '<h2 class="t-h2">Фільтри</h2>' +
      (activeCount > 0 ? '<button type="button" class="btn btn-link-muted" data-action="reset-filters">Скинути</button>' : '') +
      '</div>' +
      '<div id="desktop-filters-body" style="display:flex;flex-direction:column;gap:16px;">' +
      renderFilterControlsHtml(filters) +
      '</div>' +
      '</aside>';

    var cardsHtml = list.length > 0
      ? '<div class="feed-grid">' + list.map(function (act) { return Huddle.UI.renderActivityCard(act); }).join('') + '</div>'
      : renderEmptyState(activeCount > 0, totalActive);

    var html =
      headerHtml +
      '<main class="page-main">' +
      '<div class="feed-layout">' +
      sidebarHtml +
      '<div>' +
      introBannerHtml +
      '<div class="feed-subheader">' +
      '<span class="t-meta" style="font-weight:500;">' + countLabel + '</span>' +
      filterBtnHtml +
      '</div>' +
      cardsHtml +
      '</div>' +
      '</div>' +
      '</main>' +
      '<button type="button" class="fab" data-action="go-create" aria-label="Створити активність">' +
      Huddle.Icons.plus(24) +
      '</button>';

    return {
      html: html,
      bind: function (root) {
        var sidebarBody = root.querySelector('#desktop-filters-body');
        if (sidebarBody) {
          bindFilterControls(sidebarBody, filters, function () {
            onFiltersChange(filters);
          });
        }
      }
    };
  }

  Views.Feed = {
    render: render,
    renderFilterControlsHtml: renderFilterControlsHtml,
    bindFilterControls: bindFilterControls
  };
})(window);
