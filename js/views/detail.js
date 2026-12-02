(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var Views = Huddle.Views || (Huddle.Views = {});

  function buildActionContent(act, user, isOrg, isPart, status, overlaps) {
    var esc = Huddle.UI.esc;
    var overlapBanner = (!isPart && !isOrg && status === 'open' && overlaps.length > 0)
      ? '<div class="banner-warn">' + Huddle.Icons.alert(16) +
        '<span>У цей час у тебе вже заплановано: <strong>«' + esc(overlaps[0].title) + '»</strong>. Можна долучитися, але зваж на графік.</span></div>'
      : '';

    if (status === 'canceled') {
      return '<div class="sticky-row"><span class="badge badge-canceled">Активність скасовано</span><a href="#/feed" class="btn btn-sm btn-secondary">До стрічки</a></div>';
    }

    if (isOrg) {
      if (status === 'finished') {
        return (
          '<div class="sticky-row">' +
          '<span class="t-meta" style="font-weight:600;">Активність завершилась</span>' +
          '<button type="button" class="btn btn-primary" data-detail-summary="' + esc(act.id) + '">Як пройшло?</button>' +
          '</div>'
        );
      }
      if (status === 'archived') {
        return '<div class="sticky-row">' + Huddle.UI.renderStatusBadge(act) + '<a href="#/profile" class="btn btn-sm btn-secondary">У профіль</a></div>';
      }
      return (
        '<div class="sticky-row" style="width:100%;">' +
        '<button type="button" class="btn btn-secondary" style="flex:1;" data-action="go-edit" data-id="' + esc(act.id) + '">Редагувати</button>' +
        '<button type="button" class="btn btn-danger-soft" style="flex:1;" data-detail-cancel="' + esc(act.id) + '">Скасувати</button>' +
        '</div>'
      );
    }

    if (isPart) {
      if (status === 'finished' || status === 'archived') {
        return '<div class="sticky-row"><span class="badge badge-finished">Зустріч завершилась</span></div>';
      }
      return (
        '<div class="sticky-row">' +
        '<span class="badge badge-joined" style="height:36px;padding:0 14px;font-size:13px;">Ви берете участь ✓</span>' +
        '<button type="button" class="btn btn-secondary" data-detail-leave="' + esc(act.id) + '">Вийти</button>' +
        '</div>'
      );
    }

    if (status === 'full') {
      return overlapBanner + '<button type="button" class="btn btn-primary btn-lg btn-block" disabled>Місць немає</button>';
    }

    if (status === 'finished' || status === 'archived') {
      return '<button type="button" class="btn btn-secondary btn-lg btn-block" disabled>Зустріч уже завершилась</button>';
    }

    return overlapBanner + '<button type="button" class="btn btn-primary btn-lg btn-block" data-detail-join="' + esc(act.id) + '">Долучитися</button>';
  }

  function renderDiscussion(act, hasAccess) {
    var esc = Huddle.UI.esc;
    var msgs = act.messages || [];
    var count = msgs.length;

    if (!hasAccess) {
      return (
        '<section class="discussion-panel">' +
        '<div class="detail-section-head">' +
        '<h2 class="t-h2">Обговорення (' + count + ')</h2>' +
        '</div>' +
        '<div class="discussion-teaser">' +
        '<div class="teaser-blur">' +
        '<div class="msg-item"><div style="flex:1;"><div class="msg-head">Олексій ★ · 18:15</div><div class="msg-text">Візьміть, будь ласка, воду або чай, гра на столі.</div></div></div>' +
        '<div class="msg-item"><div style="flex:1;"><div class="msg-head">Марія · 18:22</div><div class="msg-text">Супер, буду рівно о 19:00!</div></div></div>' +
        '</div>' +
        '<div class="teaser-lock">' +
        '<button type="button" class="btn btn-secondary" data-detail-join="' + esc(act.id) + '">' +
        Huddle.Icons.lock(14) +
        '<span>Долучись, щоб читати й писати</span>' +
        '</button>' +
        '</div>' +
        '</div>' +
        '</section>'
      );
    }

    var canWrite = act.status === 'active' && !Huddle.Store.isPastActivity(act);
    var composerHtml = canWrite
      ? '<form class="composer" data-msg-form="1">' +
        '<input class="input" type="text" name="text" placeholder="Написати повідомлення..." autocomplete="off" />' +
        '<button type="submit" class="icon-btn" style="background:var(--accent);border-color:var(--accent-border);" aria-label="Надіслати">' +
        Huddle.Icons.send(16) +
        '</button>' +
        '</form>'
      : '';

    var msgsHtml = msgs.length > 0
      ? msgs.map(function (m) {
          if (m.type === 'system') {
            return '<div class="msg-system">' + esc(m.text) + '</div>';
          }
          var author = Huddle.Store.getUserById(m.authorId);
          var isOrg = author && author.id === act.organizerId;
          return (
            '<div class="msg-item">' +
            Huddle.UI.renderAvatar(author, { size: 'sm', isOrganizer: isOrg }) +
            '<div style="flex:1;min-width:0;">' +
            '<div class="msg-head">' +
            '<span>' + esc(author ? author.name : 'Учасник') + (isOrg ? ' ★' : '') + '</span>' +
            '<span class="msg-time">' + esc(m.time) + '</span>' +
            '</div>' +
            '<p class="msg-text">' + esc(m.text) + '</p>' +
            '</div>' +
            '</div>'
          );
        }).join('')
      : '<p class="t-meta" style="text-align:center;padding:12px 0;">Поки тихо — напиши перше повідомлення групі.</p>';

    return (
      '<section class="discussion-panel">' +
      '<div class="detail-section-head">' +
      '<h2 class="t-h2">Обговорення (' + count + ')</h2>' +
      '</div>' +
      composerHtml +
      '<div class="msg-list">' + msgsHtml + '</div>' +
      '</section>'
    );
  }

  function render(actId, onRefresh) {
    var esc = Huddle.UI.esc;
    var act = Huddle.Store.getActivityById(actId);

    if (!act) {
      return {
        html:
          Huddle.UI.renderHeader({ backLabel: 'Назад', backFallback: '#/feed' }) +
          '<main class="page-main"><section class="empty-state">' +
          '<h2 class="t-h2">Активність не знайдена</h2>' +
          '<p class="t-meta">Можливо, її було видалено організатором.</p>' +
          '<a href="#/feed" class="btn btn-primary">До стрічки</a>' +
          '</section></main>',
        bind: function () {}
      };
    }

    var user = Huddle.Store.getCurrentUser();
    var isOrg = Huddle.Store.isOrganizer(act, user && user.id);
    var isPart = Huddle.Store.isParticipant(act, user && user.id);
    var status = Huddle.Store.getActivityStatus(act);
    var total = Huddle.Store.getParticipantCount(act);
    var overlaps = (user && !isPart) ? Huddle.Store.findTimeOverlaps(act, user.id) : [];

    var headerHtml = Huddle.UI.renderHeader({
      backLabel: 'Назад',
      backFallback: '#/feed'
    });

    var topBadge = isOrg
      ? '<span class="badge badge-joined">Ви організатор ★</span>'
      : isPart
        ? '<span class="badge badge-joined">Ви берете участь</span>'
        : Huddle.UI.renderStatusBadge(act);

    var limitText = act.maxParticipants ? (total + ' / ' + act.maxParticipants) : String(total);
    var minText = act.minParticipants ? ' (мін. ' + act.minParticipants + ')' : '';

    var orgUser = Huddle.Store.getUserById(act.organizerId);
    var orgAvatar = Huddle.UI.renderAvatar(orgUser, { isOrganizer: true });
    var extraFriends = (act.initialCount || 1) - 1;
    var orgBlock = extraFriends > 0
      ? '<span class="organizer-group-pill">' + orgAvatar + '<span>' + esc(Huddle.UI.formatFriendsCount(extraFriends)) + '</span></span>'
      : orgAvatar;

    var avatars = [orgBlock];
    (act.participantIds || []).slice(0, 6).forEach(function (uid) {
      avatars.push(Huddle.UI.renderAvatar(Huddle.Store.getUserById(uid), {}));
    });

    var cancelNotice = status === 'canceled' && act.cancelReason
      ? '<div class="banner-warn" style="background:var(--danger-bg);border-color:var(--danger-border);color:var(--danger-ink);">' +
        Huddle.Icons.alert(16) +
        '<span>Причина скасування: «' + esc(act.cancelReason) + '»</span></div>'
      : '';

    var participantsBtnHtml = user
      ? '<button type="button" class="btn btn-sm btn-secondary" data-detail-participants="' + esc(act.id) + '">Усі</button>'
      : '<button type="button" class="btn btn-sm btn-secondary" data-detail-participants="' + esc(act.id) + '">' + Huddle.Icons.lock(13) + '<span>Усі</span></button>';

    var actionContent = buildActionContent(act, user, isOrg, isPart, status, overlaps);

    var html =
      headerHtml +
      '<main class="page-main has-sticky-bar">' +
      '<div class="detail-layout">' +
      '<section class="detail-card anim-fade-up">' +
      '<div class="card-top">' +
      Huddle.UI.renderCategoryPill(act.category, act.customCategory) +
      topBadge +
      '</div>' +
      '<div class="detail-title-row">' +
      '<h1 class="t-h1">' + esc(act.title) + '</h1>' +
      '<button type="button" class="icon-btn" data-action="share-activity" data-id="' + esc(act.id) + '" aria-label="Поділитися" title="Поділитися">' +
      Huddle.Icons.share(17) +
      '</button>' +
      '</div>' +
      cancelNotice +
      '<div class="card-meta" style="font-size:14px;gap:6px;">' +
      '<div class="meta-line">' + Huddle.Icons.calendar(15) + '<span>' + esc(Huddle.UI.formatActivityDate(act.date, act.time, act.durationLabel)) + '</span></div>' +
      '<div class="meta-line">' + Huddle.Icons.mapPin(15) + '<span>' + esc(act.location) + '</span></div>' +
      '</div>' +
      (act.description ? '<p class="t-body">' + esc(act.description) + '</p>' : '') +
      '<div class="detail-section">' +
      '<div class="detail-section-head">' +
      '<span style="font-weight:700;font-size:14px;">Учасники · ' + esc(limitText + minText) + '</span>' +
      participantsBtnHtml +
      '</div>' +
      '<div class="avatar-row" data-detail-participants="' + esc(act.id) + '" style="cursor:pointer;">' +
      avatars.join('') +
      '</div>' +
      '</div>' +
      '<div class="desktop-action-box">' + actionContent + '</div>' +
      '</section>' +
      renderDiscussion(act, isPart || isOrg) +
      '</div>' +
      '</main>' +
      '<div class="sticky-bar"><div class="sticky-bar-inner">' + actionContent + '</div></div>';

    return {
      html: html,
      bind: function (root) {
        root.querySelectorAll('[data-detail-participants]').forEach(function (el) {
          el.addEventListener('click', function () {
            if (!Huddle.Store.getCurrentUser()) {
              Huddle.Modals.openAuthModal({ type: 'view-participants', actId: act.id });
            } else {
              Huddle.Modals.openParticipantsSheet(act.id);
            }
          });
        });

        root.querySelectorAll('[data-detail-join]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (!Huddle.Store.getCurrentUser()) {
              Huddle.Modals.openAuthModal({ type: 'join', actId: act.id });
              return;
            }
            var res = Huddle.Store.joinActivity(act.id);
            if (res.ok) {
              Huddle.UI.showToast('Ти в команді! Обговорення відкрито');
              onRefresh();
            } else {
              Huddle.UI.showToast(res.error);
            }
          });
        });

        root.querySelectorAll('[data-detail-leave]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            Huddle.Store.leaveActivity(act.id);
            Huddle.UI.showToast('Ти вийшов з активності, місце звільнилось');
            onRefresh();
          });
        });

        root.querySelectorAll('[data-detail-cancel]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            Huddle.Modals.openCancelModal(act.id, function (res) {
              if (res.mode === 'deleted') {
                Huddle.Router.navigate('#/feed');
              } else {
                onRefresh();
              }
            });
          });
        });

        root.querySelectorAll('[data-detail-summary]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            Huddle.Modals.openSummarySheet(act.id, onRefresh);
          });
        });

        var msgForm = root.querySelector('[data-msg-form="1"]');
        if (msgForm) {
          msgForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var input = msgForm.querySelector('input[name="text"]');
            if (!input || !input.value.trim()) return;
            Huddle.Store.addMessage(act.id, input.value);
            onRefresh();
          });
        }
      }
    };
  }

  Views.Detail = { render: render };
})(window);
