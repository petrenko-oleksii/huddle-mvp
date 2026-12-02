(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var MONTHS_UA = ['січ', 'лют', 'бер', 'квіт', 'трав', 'черв', 'лип', 'серп', 'вер', 'жовт', 'лист', 'груд'];
  var toastTimer = null;

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatActivityDate(dateStr, timeStr, durationLabel) {
    var today = Huddle.DateUtils.today();
    var tomorrow = Huddle.DateUtils.tomorrow();
    var parts = String(dateStr || '').split('-');
    var label = dateStr;

    if (dateStr === today) {
      label = 'Сьогодні';
    } else if (dateStr === tomorrow) {
      label = 'Завтра';
    } else if (parts.length === 3) {
      var mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
      label = parseInt(parts[2], 10) + ' ' + MONTHS_UA[mIdx];
    }

    var dur = durationLabel ? ' (' + durationLabel + ')' : '';
    return label + ', ' + (timeStr || '19:00') + dur;
  }

  function renderAvatar(user, options) {
    var opts = options || {};
    var sizeCls = opts.size === 'lg' ? ' avatar-lg' : opts.size === 'sm' ? ' avatar-sm' : '';
    var orgCls = opts.isOrganizer ? ' avatar-organizer' : '';
    var bg = (user && user.avatarColor) || '#DCEEFF';
    var name = (user && user.name) || 'Гість';
    var initials = Huddle.Store.getInitials(name);

    var inner = (user && user.avatarPhoto)
      ? '<img src="' + esc(user.avatarPhoto) + '" alt="' + esc(name) + '" />'
      : '<span>' + esc(initials) + '</span>';

    var star = opts.isOrganizer
      ? '<span class="avatar-star" title="Ініціатор">' + Huddle.Icons.star(8) + '</span>'
      : '';

    return (
      '<span class="avatar' + sizeCls + orgCls + '" style="background-color:' + esc(bg) + '" title="' + esc(name) + '">' +
      inner + star +
      '</span>'
    );
  }

  function renderCategoryPill(category, customCategory) {
    var display = (category === 'Інше' && customCategory && String(customCategory).trim())
      ? String(customCategory).trim()
      : category;
    return '<span class="cat-pill" data-category="' + esc(category) + '">' + esc(display) + '</span>';
  }

  function formatFriendsCount(n) {
    var num = parseInt(n, 10) || 0;
    if (num <= 0) return '';
    var mod10 = num % 10;
    var mod100 = num % 100;
    if (mod10 === 1 && mod100 !== 11) return '+' + num + ' друг';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return '+' + num + ' друзі';
    return '+' + num + ' друзів';
  }

  function renderHeader(config) {
    var cfg = config || {};
    var user = Huddle.Store.getCurrentUser();

    var leftHtml = '';
    if (cfg.backLabel) {
      leftHtml =
        '<button type="button" class="btn btn-sm btn-ghost" data-action="back" data-fallback="' + esc(cfg.backFallback || '#/feed') + '">' +
        Huddle.Icons.arrowLeft(15) +
        '<span>' + esc(cfg.backLabel) + '</span>' +
        '</button>';
    } else {
      leftHtml =
        '<a href="#/feed" class="brand">' +
        Huddle.Icons.brandEmblem() +
        '<span>HUDDLE</span>' +
        '</a>';
    }

    var rightParts = [];
    if (cfg.showDesktopCreate) {
      rightParts.push(
        '<button type="button" class="btn btn-sm btn-primary desktop-only" data-action="go-create">' +
        Huddle.Icons.plus(16) +
        '<span>Створити активність</span>' +
        '</button>'
      );
    }

    if (cfg.customRightHtml) {
      rightParts.push(cfg.customRightHtml);
    } else if (user) {
      rightParts.push(
        '<button type="button" class="icon-btn" style="width:auto;height:auto;border:none;background:none;" data-action="go-profile" aria-label="Мій профіль">' +
        renderAvatar(user, { size: 'md' }) +
        '</button>'
      );
    } else {
      rightParts.push(
        '<button type="button" class="btn btn-sm btn-ghost" data-action="open-auth">Увійти</button>'
      );
    }

    return (
      '<header class="topbar">' +
      '<div class="topbar-inner">' +
      '<div class="topbar-left">' + leftHtml + '</div>' +
      '<div class="topbar-right">' + rightParts.join('') + '</div>' +
      '</div>' +
      '</header>'
    );
  }

  function renderStatusBadge(act) {
    var st = Huddle.Store.getActivityStatus(act);
    var total = Huddle.Store.getParticipantCount(act);
    if (st === 'canceled') return '<span class="badge badge-canceled">Скасовано</span>';
    if (st === 'finished') return '<span class="badge badge-finished">Завершено</span>';
    if (st === 'archived') {
      if (act.summary) {
        return '<span class="badge badge-joined">Явка: ' + act.summary.attendedCount + '/' + act.summary.totalTracked + ' · ' + esc(act.summary.impression) + '</span>';
      }
      return '<span class="badge badge-finished">В архіві</span>';
    }
    if (st === 'full') return '<span class="badge badge-full">Заповнено</span>';
    if (act.maxParticipants && act.maxParticipants - total === 1) {
      return '<span class="badge badge-scarcity">Залишилось 1 місце</span>';
    }
    return '';
  }

  function renderActivityCard(act, options) {
    var opts = options || {};
    var st = Huddle.Store.getActivityStatus(act);
    var total = Huddle.Store.getParticipantCount(act);
    var isFull = st === 'full';
    var countText = act.maxParticipants
      ? 'Учасники: ' + total + ' / ' + act.maxParticipants
      : 'Учасники: ' + total + ' (без обмежень)';

    var badgeHtml = renderStatusBadge(act);
    var actionsHtml = opts.actionsHtml ? '<div class="card-actions-row">' + opts.actionsHtml + '</div>' : '';

    return (
      '<article class="card card-clickable' + (isFull ? ' is-full' : '') + '" data-action="open-activity" data-id="' + esc(act.id) + '" tabindex="0" role="button">' +
      '<div class="card-top">' +
      renderCategoryPill(act.category, act.customCategory) +
      (opts.topRightHtml || '') +
      '</div>' +
      '<h2 class="card-title">' + esc(act.title) + '</h2>' +
      '<div class="card-meta">' +
      '<div class="meta-line">' + Huddle.Icons.calendar(14) + '<span>' + esc(formatActivityDate(act.date, act.time, act.durationLabel)) + '</span></div>' +
      '<div class="meta-line">' + Huddle.Icons.mapPin(14) + '<span>' + esc(act.location) + '</span></div>' +
      '</div>' +
      '<div class="card-footer">' +
      '<span class="participants-count">' + esc(countText) + '</span>' +
      badgeHtml +
      '</div>' +
      actionsHtml +
      '</article>'
    );
  }

  function showToast(message) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    if (toastTimer) clearTimeout(toastTimer);
    root.innerHTML = '<div class="toast" role="status">' + esc(message) + '</div>';
    toastTimer = setTimeout(function () {
      root.innerHTML = '';
    }, 2600);
  }

  function copyShareLink(actId) {
    var base = global.location.href.split('#')[0];
    var url = base + '#/activity/' + actId;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        function () { showToast('Посилання скопійовано — можна кидати в чат'); },
        function () { showToast('Лінк: #/activity/' + actId); }
      );
    } else {
      showToast('Лінк: #/activity/' + actId);
    }
  }

  Huddle.UI = {
    esc: esc,
    formatActivityDate: formatActivityDate,
    formatFriendsCount: formatFriendsCount,
    renderAvatar: renderAvatar,
    renderCategoryPill: renderCategoryPill,
    renderHeader: renderHeader,
    renderStatusBadge: renderStatusBadge,
    renderActivityCard: renderActivityCard,
    showToast: showToast,
    copyShareLink: copyShareLink
  };
})(window);
