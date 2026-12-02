(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var Views = Huddle.Views || (Huddle.Views = {});

  var DURATIONS = ['~1 год', '~2 год', '~3+ год', 'Інша'];

  function render(mode, actId) {
    var esc = Huddle.UI.esc;
    var user = Huddle.Store.getCurrentUser();
    var isEdit = mode === 'edit';
    var existing = isEdit ? Huddle.Store.getActivityById(actId) : null;

    if (!user) {
      return {
        html:
          Huddle.UI.renderHeader({ backLabel: 'Назад', backFallback: '#/feed' }) +
          '<main class="page-main"><section class="empty-state">' +
          '<h2 class="t-h2">Потрібен вхід у профіль</h2>' +
          '<p class="t-meta">Увійди за кілька секунд, щоб створити вечірню активність.</p>' +
          '<button type="button" class="btn btn-primary" data-form-login="1">Увійти</button>' +
          '</section></main>',
        bind: function (root) {
          var btn = root.querySelector('[data-form-login="1"]');
          if (btn) btn.addEventListener('click', function () {
            Huddle.Modals.openAuthModal({ type: 'create' });
          });
        }
      };
    }

    if (isEdit && (!existing || existing.organizerId !== user.id)) {
      return {
        html:
          Huddle.UI.renderHeader({ backLabel: 'Назад', backFallback: '#/feed' }) +
          '<main class="page-main"><section class="empty-state">' +
          '<h2 class="t-h2">Редагування недоступне</h2>' +
          '<a href="#/feed" class="btn btn-primary">До стрічки</a>' +
          '</section></main>',
        bind: function () {}
      };
    }

    var presetDurations = ['~1 год', '~2 год', '~3+ год'];
    var existingIsCustomDur = existing && presetDurations.indexOf(existing.durationLabel) === -1;

    var draft = isEdit ? {
      title: existing.title,
      category: existing.category,
      customCategory: existing.customCategory || '',
      description: existing.description || '',
      date: existing.date,
      time: existing.time,
      durationLabel: existingIsCustomDur ? 'Інша' : (existing.durationLabel || '~2 год'),
      customDuration: existingIsCustomDur ? String(existing.durationHours || 1.5) : '1.5',
      location: existing.location,
      initialCount: existing.initialCount || 1,
      minParticipants: existing.minParticipants ? String(existing.minParticipants) : '',
      maxParticipants: existing.maxParticipants ? String(existing.maxParticipants) : ''
    } : {
      title: '',
      category: 'Настілки',
      customCategory: '',
      description: '',
      date: Huddle.DateUtils.today(),
      time: '19:30',
      durationLabel: '~2 год',
      customDuration: '1.5',
      location: '',
      initialCount: 1,
      minParticipants: '',
      maxParticipants: ''
    };

    var fieldErrors = {};
    var pageTitle = isEdit ? 'Редагувати активність' : 'Нова активність';
    var backFallback = isEdit ? ('#/activity/' + existing.id) : '#/feed';

    function fieldErrHtml(key) {
      return fieldErrors[key] ? '<span class="field-error">' + esc(fieldErrors[key]) + '</span>' : '';
    }

    function invalidCls(key) {
      return fieldErrors[key] ? ' is-invalid' : '';
    }

    function buildFormContent(isInitial) {
      var catChips = Huddle.CATEGORIES.map(function (cat) {
        var active = draft.category === cat;
        return (
          '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-form-cat="' + esc(cat) + '">' +
          (active ? Huddle.Icons.check(13) : '') + esc(cat) +
          '</button>'
        );
      }).join('');

      var customCatHtml = draft.category === 'Інше'
        ? '<input id="f-custom-cat" class="input" style="margin-top:6px;" type="text" value="' + esc(draft.customCategory) + '" placeholder="Уточни формат (наприклад: Гітара, Кава, Малювання)" />'
        : '';

      var durChips = DURATIONS.map(function (d) {
        var active = draft.durationLabel === d;
        return (
          '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-form-dur="' + esc(d) + '">' +
          (active ? Huddle.Icons.check(13) : '') + esc(d) +
          '</button>'
        );
      }).join('');

      var customDurHtml = draft.durationLabel === 'Інша'
        ? '<div style="display:flex;align-items:center;gap:8px;margin-top:6px;">' +
          '<input id="f-custom-dur" class="input' + invalidCls('customDuration') + '" style="max-width:130px;" type="number" min="0.5" max="12" step="0.5" value="' + esc(draft.customDuration) + '" />' +
          '<span class="t-meta" style="font-weight:600;">год</span>' +
          '</div>' + fieldErrHtml('customDuration')
        : '';

      var footerButtons = isEdit
        ? '<a href="#/activity/' + esc(existing.id) + '" class="btn btn-secondary">Скасувати</a>' +
          '<button type="submit" form="activity-form" class="btn btn-primary" style="flex:1;">Зберегти зміни</button>'
        : '<button type="submit" form="activity-form" class="btn btn-primary btn-lg btn-block">Опублікувати активність</button>';

      return {
        body:
          '<form id="activity-form" class="form-card' + (isInitial ? ' anim-fade-up' : '') + '" novalidate>' +
          '<h1 class="t-h1">' + esc(pageTitle) + '</h1>' +
          '<div class="field">' +
          '<label class="field-label" for="f-title">Назва активності *</label>' +
          '<input id="f-title" class="input' + invalidCls('title') + '" type="text" value="' + esc(draft.title) + '" placeholder="Наприклад: Настілка Catan для новачків" required />' +
          fieldErrHtml('title') +
          '</div>' +
          '<div class="field">' +
          '<span class="field-label">Тип активності *</span>' +
          '<div class="chip-group">' + catChips + '</div>' +
          customCatHtml +
          '</div>' +
          '<div class="field">' +
          '<label class="field-label" for="f-desc">Опис (формат, атмосфера, що взяти)</label>' +
          '<textarea id="f-desc" class="textarea" placeholder="Спокійна вечірня гра, правила поясню за 10 хв...">' + esc(draft.description) + '</textarea>' +
          '</div>' +
          '<div class="form-row-2">' +
          '<div class="field">' +
          '<label class="field-label" for="f-date">Дата *</label>' +
          '<input id="f-date" class="input' + invalidCls('date') + '" type="date" value="' + esc(draft.date) + '" required />' +
          fieldErrHtml('date') +
          '</div>' +
          '<div class="field">' +
          '<label class="field-label" for="f-time">Час початку *</label>' +
          '<input id="f-time" class="input' + invalidCls('time') + '" type="time" value="' + esc(draft.time) + '" required />' +
          fieldErrHtml('time') +
          '</div>' +
          '</div>' +
          '<div class="field">' +
          '<span class="field-label">Тривалість</span>' +
          '<div class="chip-group">' + durChips + '</div>' +
          customDurHtml +
          '</div>' +
          '<div class="field">' +
          '<label class="field-label" for="f-loc">Локація *</label>' +
          '<input id="f-loc" class="input' + invalidCls('location') + '" type="text" value="' + esc(draft.location) + '" placeholder="Гуртожиток №8, хол 3 поверху" required />' +
          fieldErrHtml('location') +
          '</div>' +
          '<div class="field">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
          '<div>' +
          '<div class="field-label">Уже є учасників</div>' +
          '<div class="field-hint">Якщо стартуєш із друзями</div>' +
          '</div>' +
          '<div class="stepper">' +
          '<button type="button" class="icon-btn" data-step="-1" aria-label="Менше">' + Huddle.Icons.minus(15) + '</button>' +
          '<span class="stepper-val" id="stepper-val">' + draft.initialCount + '</span>' +
          '<button type="button" class="icon-btn" data-step="1" aria-label="Більше">' + Huddle.Icons.plus(15) + '</button>' +
          '</div>' +
          '</div>' +
          '</div>' +
          '<div class="form-row-2">' +
          '<div class="field">' +
          '<label class="field-label" for="f-min">Бажано від</label>' +
          '<input id="f-min" class="input' + invalidCls('minParticipants') + '" type="number" min="2" value="' + esc(draft.minParticipants) + '" placeholder="Опційно" />' +
          fieldErrHtml('minParticipants') +
          '</div>' +
          '<div class="field">' +
          '<label class="field-label" for="f-max">Максимум місць</label>' +
          '<input id="f-max" class="input' + invalidCls('maxParticipants') + '" type="number" min="2" value="' + esc(draft.maxParticipants) + '" placeholder="Без обмежень" />' +
          fieldErrHtml('maxParticipants') +
          '</div>' +
          '</div>' +
          '<div class="form-desktop-footer">' + footerButtons + '</div>' +
          '</form>',
        footerButtons: footerButtons
      };
    }

    var built = buildFormContent(true);
    var html =
      Huddle.UI.renderHeader({ backLabel: 'Назад', backFallback: backFallback }) +
      '<main class="page-main has-sticky-bar"><div class="form-container" id="form-host">' +
      built.body +
      '</div></main>' +
      '<div class="sticky-bar"><div class="sticky-bar-inner"><div class="sticky-row" style="width:100%;">' +
      built.footerButtons +
      '</div></div></div>';

    return {
      html: html,
      bind: function (root) {
        function syncInputs() {
          var t = root.querySelector('#f-title');
          var cc = root.querySelector('#f-custom-cat');
          var dsc = root.querySelector('#f-desc');
          var dt = root.querySelector('#f-date');
          var tm = root.querySelector('#f-time');
          var cd = root.querySelector('#f-custom-dur');
          var lc = root.querySelector('#f-loc');
          var mn = root.querySelector('#f-min');
          var mx = root.querySelector('#f-max');
          if (t) draft.title = t.value;
          if (cc) draft.customCategory = cc.value;
          if (dsc) draft.description = dsc.value;
          if (dt) draft.date = dt.value;
          if (tm) draft.time = tm.value;
          if (cd) draft.customDuration = cd.value;
          if (lc) draft.location = lc.value;
          if (mn) draft.minParticipants = mn.value;
          if (mx) draft.maxParticipants = mx.value;
        }

        function rerenderForm(focusFirstInvalid) {
          syncInputs();
          var host = root.querySelector('#form-host');
          if (!host) return;
          host.innerHTML = buildFormContent(false).body;
          attachHandlers();
          if (focusFirstInvalid) {
            var firstBad = host.querySelector('.is-invalid');
            if (firstBad) {
              firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
              firstBad.focus({ preventScroll: true });
            }
          }
        }

        function attachHandlers() {
          root.querySelectorAll('[data-form-cat]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              draft.category = btn.getAttribute('data-form-cat');
              rerenderForm(false);
            });
          });

          root.querySelectorAll('[data-form-dur]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              draft.durationLabel = btn.getAttribute('data-form-dur');
              rerenderForm(false);
            });
          });

          root.querySelectorAll('[data-step]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var delta = parseInt(btn.getAttribute('data-step'), 10);
              draft.initialCount = Math.max(1, Math.min(20, draft.initialCount + delta));
              var valEl = root.querySelector('#stepper-val');
              if (valEl) valEl.textContent = String(draft.initialCount);
              btn.blur();
            });
          });

          var formEl = root.querySelector('#activity-form');
          if (formEl) {
            formEl.addEventListener('submit', function (e) {
              e.preventDefault();
              syncInputs();
              fieldErrors = {};

              if (!draft.title.trim()) {
                fieldErrors.title = 'Додай назву активності';
              }
              if (!draft.date) {
                fieldErrors.date = 'Вкажи дату';
              }
              if (!draft.time) {
                fieldErrors.time = 'Вкажи час початку';
              }
              var durHours = null;
              var durLabel = draft.durationLabel;
              if (draft.durationLabel === 'Інша') {
                durHours = parseFloat(draft.customDuration);
                if (!durHours || durHours < 0.5 || durHours > 12) {
                  fieldErrors.customDuration = 'Вкажи тривалість від 0.5 до 12 год';
                } else {
                  durLabel = '~' + String(durHours).replace('.', ',') + ' год';
                }
              }
              if (!draft.location.trim()) {
                fieldErrors.location = 'Вкажи локацію на кампусі';
              }
              var minP = draft.minParticipants ? parseInt(draft.minParticipants, 10) : null;
              var maxP = draft.maxParticipants ? parseInt(draft.maxParticipants, 10) : null;
              if (minP !== null && minP < 2) {
                fieldErrors.minParticipants = 'Мінімум від 2 учасників';
              }
              if (maxP !== null && maxP < 2) {
                fieldErrors.maxParticipants = 'Мінімум від 2 учасників';
              } else if (maxP !== null && minP !== null && maxP < minP) {
                fieldErrors.maxParticipants = 'Максимум не може бути меншим за мінімум';
              }

              if (Object.keys(fieldErrors).length > 0) {
                rerenderForm(true);
                return;
              }

              var payload = {
                title: draft.title,
                category: draft.category,
                customCategory: draft.customCategory,
                description: draft.description,
                date: draft.date,
                time: draft.time,
                durationLabel: durLabel,
                durationHours: durHours,
                location: draft.location,
                initialCount: draft.initialCount,
                minParticipants: draft.minParticipants,
                maxParticipants: draft.maxParticipants
              };

              if (isEdit) {
                var upd = Huddle.Store.updateActivity(existing.id, payload);
                if (!upd.ok) {
                  fieldErrors.maxParticipants = upd.error;
                  rerenderForm(true);
                  return;
                }
                Huddle.UI.showToast('Зміни збережено');
                Huddle.Router.navigate('#/activity/' + existing.id);
              } else {
                Huddle.Store.createActivity(payload);
                Huddle.UI.showToast('Активність опубліковано!');
                Huddle.App.setProfileTab('created');
                Huddle.Router.navigate('#/profile');
              }
            });
          }
        }

        attachHandlers();
      }
    };
  }

  Views.Form = { render: render };
})(window);
