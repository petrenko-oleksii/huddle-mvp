(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var activeBackdropKeyHandler = null;

  function modalRoot() {
    return document.getElementById('modal-root');
  }

  function closeModal() {
    var root = modalRoot();
    if (root) root.innerHTML = '';
    if (activeBackdropKeyHandler) {
      document.removeEventListener('keydown', activeBackdropKeyHandler);
      activeBackdropKeyHandler = null;
    }
  }

  function attachSwipeToDismiss(sheetEl) {
    var handle = sheetEl.querySelector('.sheet-handle');
    var header = sheetEl.querySelector('.sheet-header');
    var dragging = false;
    var startY = 0;
    var currentDy = 0;

    function onStart(e) {
      if (global.innerWidth >= 960) return;
      if (e.target.closest('button, input, a')) return;
      dragging = true;
      startY = e.clientY;
      currentDy = 0;
      sheetEl.style.transition = 'none';
      if (e.currentTarget.setPointerCapture) {
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      }
    }

    function onMove(e) {
      if (!dragging) return;
      currentDy = Math.max(0, e.clientY - startY);
      sheetEl.style.transform = 'translateY(' + currentDy + 'px)';
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      sheetEl.style.transition = 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)';
      if (currentDy > 80) {
        sheetEl.style.transform = 'translateY(100%)';
        setTimeout(closeModal, 180);
      } else {
        sheetEl.style.transform = 'translateY(0)';
      }
    }

    [handle, header].forEach(function (target) {
      if (!target) return;
      target.addEventListener('pointerdown', onStart);
      target.addEventListener('pointermove', onMove);
      target.addEventListener('pointerup', onEnd);
      target.addEventListener('pointercancel', onEnd);
    });
  }

  function ensureModalShell(title) {
    var root = modalRoot();
    if (!root) return null;

    var existingSheet = root.querySelector('.sheet');
    if (existingSheet) {
      var titleEl = existingSheet.querySelector('.sheet-header h2');
      if (titleEl) titleEl.textContent = title;
      existingSheet.setAttribute('aria-label', title);
      return existingSheet;
    }

    root.innerHTML =
      '<div class="modal-backdrop" data-modal-backdrop="1">' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + Huddle.UI.esc(title) + '">' +
      '<div class="sheet-handle"></div>' +
      '<div class="sheet-header">' +
      '<h2 class="t-h2">' + Huddle.UI.esc(title) + '</h2>' +
      '<button type="button" class="icon-btn" data-modal-close="1" aria-label="Закрити">' + Huddle.Icons.close(17) + '</button>' +
      '</div>' +
      '<div class="sheet-body"></div>' +
      '<div class="sheet-footer"></div>' +
      '</div>' +
      '</div>';

    var backdrop = root.querySelector('[data-modal-backdrop="1"]');
    var sheet = root.querySelector('.sheet');

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop || e.target.closest('[data-modal-close="1"]')) {
        closeModal();
      }
    });

    attachSwipeToDismiss(sheet);

    if (activeBackdropKeyHandler) {
      document.removeEventListener('keydown', activeBackdropKeyHandler);
    }
    activeBackdropKeyHandler = function (e) {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', activeBackdropKeyHandler);

    return sheet;
  }

  function renderModalShell(title, bodyHtml, footerHtml) {
    var sheet = ensureModalShell(title);
    if (!sheet) return;
    var bodyEl = sheet.querySelector('.sheet-body');
    var footerEl = sheet.querySelector('.sheet-footer');
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    if (footerEl) {
      if (footerHtml) {
        footerEl.innerHTML = footerHtml;
        footerEl.hidden = false;
      } else {
        footerEl.innerHTML = '';
        footerEl.hidden = true;
      }
    }
  }

  function resizeImageFile(file, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var max = 160;
        var scale = Math.min(max / img.width, max / img.height, 1);
        var w = Math.round(img.width * scale);
        var h = Math.round(img.height * scale);
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function renderInterestsEditorHtml(selectedInterests) {
    var esc = Huddle.UI.esc;
    var presetChips = Huddle.CATEGORIES.map(function (cat) {
      var active = selectedInterests.indexOf(cat) !== -1;
      return (
        '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-interest="' + esc(cat) + '">' +
        (active ? Huddle.Icons.check(13) : '') + esc(cat) +
        '</button>'
      );
    }).join('');

    var customInterests = selectedInterests.filter(function (item) {
      return Huddle.CATEGORIES.indexOf(item) === -1;
    });

    var customChips = customInterests.map(function (item) {
      return (
        '<button type="button" class="chip is-active" data-interest-remove="' + esc(item) + '">' +
        esc(item) + ' ×' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="field">' +
      '<span class="field-label">Інтереси</span>' +
      '<div class="chip-group">' + presetChips + customChips + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:4px;">' +
      '<input id="custom-interest-input" class="input" style="height:38px;font-size:13px;" type="text" placeholder="Свій інтерес (напр. Гітара, Біг)" />' +
      '<button type="button" class="btn btn-sm btn-secondary" style="height:38px;" data-interest-add="1">Додати</button>' +
      '</div>' +
      '</div>'
    );
  }

  function bindInterestsEditor(container, selectedInterests, onUpdate) {
    container.querySelectorAll('[data-interest]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-interest');
        var idx = selectedInterests.indexOf(cat);
        if (idx === -1) selectedInterests.push(cat);
        else selectedInterests.splice(idx, 1);
        onUpdate();
      });
    });

    container.querySelectorAll('[data-interest-remove]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-interest-remove');
        var idx = selectedInterests.indexOf(val);
        if (idx !== -1) selectedInterests.splice(idx, 1);
        onUpdate();
      });
    });

    var customInput = container.querySelector('#custom-interest-input');
    var addBtn = container.querySelector('[data-interest-add="1"]');
    function addCustom() {
      if (!customInput) return;
      var val = customInput.value.trim();
      if (!val) return;
      if (selectedInterests.indexOf(val) === -1) {
        selectedInterests.push(val);
      }
      onUpdate();
    }
    if (addBtn) addBtn.addEventListener('click', addCustom);
    if (customInput) {
      customInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          addCustom();
        }
      });
    }
  }

  function openFilterSheet(currentFilters, onApply) {
    var draft = {
      categories: currentFilters.categories.slice(),
      datePreset: currentFilters.datePreset,
      customDate: currentFilters.customDate,
      sizes: currentFilters.sizes.slice()
    };

    function render() {
      var count = Huddle.Store.getFeedActivities(draft).length;
      var body = Huddle.Views.Feed.renderFilterControlsHtml(draft);
      var footer =
        '<button type="button" class="btn btn-secondary" data-filter-reset="1">Скинути всі</button>' +
        '<button type="button" class="btn btn-primary" data-filter-apply="1">Показати (' + count + ')</button>';
      renderModalShell('Фільтри', body, footer);

      var root = modalRoot();
      Huddle.Views.Feed.bindFilterControls(root, draft, render);
      root.querySelector('[data-filter-reset="1"]').addEventListener('click', function () {
        draft = { categories: [], datePreset: null, customDate: '', sizes: [] };
        render();
      });
      root.querySelector('[data-filter-apply="1"]').addEventListener('click', function () {
        closeModal();
        onApply(draft);
      });
    }

    render();
  }

  function openAuthModal(pendingAction) {
    var esc = Huddle.UI.esc;
    var step = 'choose'; // 'choose' | 'code' | 'profile'
    var emailVal = 'student@kpi.ua';
    var demoCode = String(Math.floor(1000 + Math.random() * 9000));
    var profileDraft = {
      name: '',
      bio: '',
      interests: [],
      avatarColor: Huddle.AVATAR_COLORS[0],
      avatarPhoto: null
    };
    var errorMsg = '';

    function finishAuth() {
      closeModal();
      Huddle.App.executePendingAction(pendingAction);
    }

    function renderStep() {
      var body = '';
      var footer = '';

      if (step === 'choose') {
        body =
          '<p class="t-meta">Щоб бачити учасників, долучатися та створювати активності.</p>' +
          '<button type="button" class="btn btn-dark btn-lg btn-block" data-auth-google="1">' +
          Huddle.Icons.google() +
          '<span>Продовжити з Google (Олексій)</span>' +
          '</button>' +
          '<div style="display:flex;align-items:center;gap:10px;color:var(--ink-soft);font-size:12px;">' +
          '<span style="flex:1;height:1px;background:var(--border);"></span>' +
          '<span>або через Email-код</span>' +
          '<span style="flex:1;height:1px;background:var(--border);"></span>' +
          '</div>' +
          '<div class="field">' +
          '<label class="field-label" for="auth-email">Email</label>' +
          '<input id="auth-email" class="input' + (errorMsg ? ' is-invalid' : '') + '" type="email" value="' + esc(emailVal) + '" placeholder="student@kpi.ua" />' +
          (errorMsg ? '<span class="field-error">' + esc(errorMsg) + '</span>' : '') +
          '</div>';
        footer =
          '<button type="button" class="btn btn-primary btn-block" data-auth-send="1">Надіслати код</button>';
        renderModalShell('Увійди, щоб продовжити', body, footer);

        var root = modalRoot();
        root.querySelector('[data-auth-google="1"]').addEventListener('click', function () {
          Huddle.Store.loginAsGoogleDemo();
          Huddle.UI.showToast('Ви увійшли як Олексій');
          finishAuth();
        });
        root.querySelector('[data-auth-send="1"]').addEventListener('click', function () {
          var input = root.querySelector('#auth-email');
          emailVal = (input ? input.value : '').trim();
          if (!emailVal || emailVal.indexOf('@') === -1) {
            errorMsg = 'Вкажи коректний email';
            renderStep();
            return;
          }
          errorMsg = '';
          step = 'code';
          renderStep();
        });
      } else if (step === 'code') {
        body =
          '<p class="t-meta">Код надіслано на <strong>' + esc(emailVal) + '</strong></p>' +
          '<div class="banner-warn" style="background:var(--bg-subtle);border-color:var(--border);color:var(--ink);">' +
          '<span>Демо-код для входу: <strong style="font-size:15px;letter-spacing:0.08em;">' + demoCode + '</strong></span>' +
          '</div>' +
          '<div class="field">' +
          '<label class="field-label" for="auth-code">4-значний код</label>' +
          '<input id="auth-code" class="input' + (errorMsg ? ' is-invalid' : '') + '" type="text" inputmode="numeric" maxlength="4" value="' + demoCode + '" placeholder="0000" />' +
          (errorMsg ? '<span class="field-error">' + esc(errorMsg) + '</span>' : '') +
          '</div>';
        footer =
          '<button type="button" class="btn btn-secondary" data-auth-back="1">Назад</button>' +
          '<button type="button" class="btn btn-primary" data-auth-verify="1">Підтвердити</button>';
        renderModalShell('Підтвердження входу', body, footer);

        var root2 = modalRoot();
        root2.querySelector('[data-auth-back="1"]').addEventListener('click', function () {
          errorMsg = '';
          step = 'choose';
          renderStep();
        });
        root2.querySelector('[data-auth-verify="1"]').addEventListener('click', function () {
          var codeInput = root2.querySelector('#auth-code');
          var entered = (codeInput ? codeInput.value : '').trim();
          if (entered !== demoCode) {
            errorMsg = 'Невірний код. Використай демо-код ' + demoCode;
            renderStep();
            return;
          }
          errorMsg = '';
          var existing = Huddle.Store.findUserByEmail(emailVal);
          if (existing) {
            Huddle.Store.loginExistingEmail(emailVal);
            Huddle.UI.showToast('З поверненням, ' + existing.name + '!');
            finishAuth();
          } else {
            step = 'profile';
            renderStep();
          }
        });
      } else if (step === 'profile') {
        var previewAvatar = Huddle.UI.renderAvatar({
          name: profileDraft.name || 'Ти',
          avatarColor: profileDraft.avatarColor,
          avatarPhoto: profileDraft.avatarPhoto
        }, { size: 'lg' });

        var swatchesHtml = Huddle.AVATAR_COLORS.map(function (c) {
          var activeStyle = profileDraft.avatarColor === c && !profileDraft.avatarPhoto
            ? 'box-shadow:0 0 0 2px var(--ink);'
            : 'border:1px solid var(--border);';
          return (
            '<button type="button" data-swatch="' + c + '" aria-label="Колір аватара" ' +
            'style="width:26px;height:26px;border-radius:999px;background:' + c + ';' + activeStyle + '"></button>'
          );
        }).join('');

        body =
          '<div style="display:flex;align-items:center;gap:14px;">' +
          previewAvatar +
          '<div style="display:flex;flex-direction:column;gap:8px;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<label class="btn btn-sm btn-secondary" style="cursor:pointer;">+ Фото<input type="file" accept="image/*" class="sr-only" data-photo-upload="1" /></label>' +
          (profileDraft.avatarPhoto ? '<button type="button" class="btn btn-sm btn-link-muted" data-photo-clear="1">Прибрати</button>' : '') +
          '</div>' +
          '<div style="display:flex;gap:6px;align-items:center;">' + swatchesHtml + '</div>' +
          '</div>' +
          '</div>' +
          '<div class="field">' +
          '<label class="field-label" for="prof-name">Ім\'я *</label>' +
          '<input id="prof-name" class="input' + (errorMsg ? ' is-invalid' : '') + '" type="text" value="' + esc(profileDraft.name) + '" placeholder="Як до тебе звертатися" />' +
          (errorMsg ? '<span class="field-error">' + esc(errorMsg) + '</span>' : '') +
          '</div>' +
          '<div class="field">' +
          '<label class="field-label" for="prof-bio">Коротке біо</label>' +
          '<input id="prof-bio" class="input" type="text" value="' + esc(profileDraft.bio) + '" placeholder="Факультет / курс / улюблені формати" />' +
          '</div>' +
          renderInterestsEditorHtml(profileDraft.interests);

        footer =
          '<button type="button" class="btn btn-primary btn-block" data-profile-save="1">Готово — повернутися назад</button>';
        renderModalShell('Перший профіль', body, footer);

        var root3 = modalRoot();
        var nameEl = root3.querySelector('#prof-name');
        var bioEl = root3.querySelector('#prof-bio');
        nameEl.addEventListener('input', function () { profileDraft.name = nameEl.value; });
        bioEl.addEventListener('input', function () { profileDraft.bio = bioEl.value; });

        root3.querySelectorAll('[data-swatch]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            profileDraft.avatarPhoto = null;
            profileDraft.avatarColor = btn.getAttribute('data-swatch');
            renderStep();
          });
        });

        var fileEl = root3.querySelector('[data-photo-upload="1"]');
        if (fileEl) {
          fileEl.addEventListener('change', function () {
            if (fileEl.files && fileEl.files[0]) {
              resizeImageFile(fileEl.files[0], function (dataUrl) {
                profileDraft.avatarPhoto = dataUrl;
                renderStep();
              });
            }
          });
        }
        var clearEl = root3.querySelector('[data-photo-clear="1"]');
        if (clearEl) {
          clearEl.addEventListener('click', function () {
            profileDraft.avatarPhoto = null;
            renderStep();
          });
        }

        bindInterestsEditor(root3, profileDraft.interests, renderStep);

        root3.querySelector('[data-profile-save="1"]').addEventListener('click', function () {
          if (!profileDraft.name.trim()) {
            errorMsg = 'Вкажи своє ім\'я';
            renderStep();
            return;
          }
          Huddle.Store.registerNewUser({
            email: emailVal,
            name: profileDraft.name,
            bio: profileDraft.bio,
            interests: profileDraft.interests,
            avatarColor: profileDraft.avatarColor,
            avatarPhoto: profileDraft.avatarPhoto
          });
          Huddle.UI.showToast('Профіль створено!');
          finishAuth();
        });
      }
    }

    renderStep();
  }

  function openParticipantsSheet(actId) {
    var esc = Huddle.UI.esc;
    var act = Huddle.Store.getActivityById(actId);
    if (!act) return;

    var extraFriends = (act.initialCount || 1) - 1;
    var listIds = [act.organizerId].concat(act.participantIds || []);
    var rowsHtml = listIds.map(function (uid, index) {
      var u = Huddle.Store.getUserById(uid);
      if (!u) return '';
      var isOrg = index === 0;
      var tags = (u.interests || []).map(function (t) {
        var catKey = Huddle.CATEGORIES.indexOf(t) !== -1 ? t : 'Інше';
        return '<span class="cat-pill" data-category="' + esc(catKey) + '">' + esc(t) + '</span>';
      }).join('');
      var friendsTag = (isOrg && extraFriends > 0)
        ? '<span class="badge badge-full">' + esc(Huddle.UI.formatFriendsCount(extraFriends)) + '</span>'
        : '';
      return (
        '<div class="participant-row">' +
        Huddle.UI.renderAvatar(u, { isOrganizer: isOrg }) +
        '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px;">' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
        '<strong style="font-size:14px;">' + esc(u.name) + '</strong>' +
        friendsTag +
        (isOrg ? '<span class="badge badge-scarcity">★ Ініціатор</span>' : '') +
        '</div>' +
        (u.bio ? '<p class="t-meta">' + esc(u.bio) + '</p>' : '') +
        (tags ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;">' + tags + '</div>' : '') +
        '</div>' +
        '</div>'
      );
    }).join('');

    var total = Huddle.Store.getParticipantCount(act);
    renderModalShell('Учасники (' + total + ')', rowsHtml, '');
  }

  function openCancelModal(actId, onDone) {
    var esc = Huddle.UI.esc;
    var act = Huddle.Store.getActivityById(actId);
    if (!act) return;
    var hasParticipants = act.participantIds && act.participantIds.length > 0;
    var reason = '';
    var err = '';

    function render() {
      var body = hasParticipants
        ? '<p class="t-body">В активності вже є учасники (' + act.participantIds.length + '). Напиши коротку причину скасування — вона з\'явиться в обговоренні.</p>' +
          '<div class="field">' +
          '<label class="field-label" for="cancel-reason">Причина скасування *</label>' +
          '<textarea id="cancel-reason" class="textarea' + (err ? ' is-invalid' : '') + '" placeholder="Наприклад: захворів / переносимо на наступний тиждень">' + esc(reason) + '</textarea>' +
          (err ? '<span class="field-error">' + esc(err) + '</span>' : '') +
          '</div>'
        : '<p class="t-body">Долучених учасників ще немає. Активність «' + esc(act.title) + '» буде видалено зі стрічки.</p>';

      var footer =
        '<button type="button" class="btn btn-secondary" data-modal-close="1">Залишити</button>' +
        '<button type="button" class="btn btn-danger-soft" data-cancel-confirm="1">' +
        (hasParticipants ? 'Скасувати активність' : 'Видалити') +
        '</button>';

      renderModalShell('Скасування активності', body, footer);
      var root = modalRoot();
      var ta = root.querySelector('#cancel-reason');
      if (ta) ta.addEventListener('input', function () { reason = ta.value; });

      root.querySelector('[data-cancel-confirm="1"]').addEventListener('click', function () {
        if (hasParticipants && !reason.trim()) {
          err = 'Вкажи коротку причину для учасників';
          render();
          return;
        }
        var res = Huddle.Store.cancelActivity(actId, reason);
        closeModal();
        if (res.ok) {
          Huddle.UI.showToast(res.mode === 'deleted' ? 'Активність видалено' : 'Активність скасовано');
          if (onDone) onDone(res);
        }
      });
    }

    render();
  }

  function openSummarySheet(actId, onDone) {
    var esc = Huddle.UI.esc;
    var act = Huddle.Store.getActivityById(actId);
    if (!act) return;

    var attendedIds = act.participantIds.slice();
    var impression = 'Чудово';
    var note = '';

    function render() {
      var checksHtml = act.participantIds.length > 0
        ? act.participantIds.map(function (uid) {
            var u = Huddle.Store.getUserById(uid);
            if (!u) return '';
            var checked = attendedIds.indexOf(uid) !== -1;
            return (
              '<label class="participant-check-row">' +
              '<span style="display:flex;align-items:center;gap:10px;">' +
              Huddle.UI.renderAvatar(u, { size: 'sm' }) +
              '<span style="font-weight:600;font-size:14px;">' + esc(u.name) + '</span>' +
              '</span>' +
              '<input type="checkbox" data-attend-id="' + esc(uid) + '"' + (checked ? ' checked' : '') + ' />' +
              '</label>'
            );
          }).join('')
        : '<p class="t-meta">Зареєстрованих учасників не було.</p>';

      var impressions = ['Чудово', 'Норм', 'Не склалося'];
      var impHtml = impressions.map(function (item) {
        var active = impression === item;
        return (
          '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-imp="' + esc(item) + '">' +
          (active ? Huddle.Icons.check(13) : '') + esc(item) +
          '</button>'
        );
      }).join('');

      var body =
        '<div class="field">' +
        '<span class="field-label">Хто був на зустрічі:</span>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' + checksHtml + '</div>' +
        '</div>' +
        '<div class="field">' +
        '<span class="field-label">Враження</span>' +
        '<div class="chip-group">' + impHtml + '</div>' +
        '</div>' +
        '<div class="field">' +
        '<label class="field-label" for="sum-note">Приватна нотатка для себе</label>' +
        '<input id="sum-note" class="input" type="text" value="' + esc(note) + '" placeholder="Що повторити наступного разу..." />' +
        '</div>' +
        '<p class="field-hint">Після збереження активність перейде у вкладку «Архів».</p>';

      var footer =
        '<button type="button" class="btn btn-secondary" data-modal-close="1">Пізніше</button>' +
        '<button type="button" class="btn btn-primary" data-sum-save="1">Зберегти</button>';

      renderModalShell('Як пройшло?', body, footer);
      var root = modalRoot();
      var noteEl = root.querySelector('#sum-note');
      noteEl.addEventListener('input', function () { note = noteEl.value; });

      root.querySelectorAll('[data-attend-id]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var uid = cb.getAttribute('data-attend-id');
          var idx = attendedIds.indexOf(uid);
          if (cb.checked && idx === -1) attendedIds.push(uid);
          if (!cb.checked && idx !== -1) attendedIds.splice(idx, 1);
        });
      });

      root.querySelectorAll('[data-imp]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          impression = btn.getAttribute('data-imp');
          render();
        });
      });

      root.querySelector('[data-sum-save="1"]').addEventListener('click', function () {
        Huddle.Store.submitSummary(actId, {
          attendedIds: attendedIds,
          impression: impression,
          note: note
        });
        closeModal();
        Huddle.UI.showToast('Підсумки збережено в архів');
        if (onDone) onDone();
      });
    }

    render();
  }

  function openEditProfileModal(onSaved) {
    var user = Huddle.Store.getCurrentUser();
    if (!user) return;
    var esc = Huddle.UI.esc;
    var draft = {
      name: user.name,
      bio: user.bio || '',
      interests: (user.interests || []).slice(),
      avatarColor: user.avatarColor,
      avatarPhoto: user.avatarPhoto || null
    };
    var err = '';

    function render() {
      var preview = Huddle.UI.renderAvatar(draft, { size: 'lg' });
      var swatchesHtml = Huddle.AVATAR_COLORS.map(function (c) {
        var activeStyle = draft.avatarColor === c && !draft.avatarPhoto
          ? 'box-shadow:0 0 0 2px var(--ink);'
          : 'border:1px solid var(--border);';
        return (
          '<button type="button" data-swatch="' + c + '" aria-label="Колір аватара" ' +
          'style="width:26px;height:26px;border-radius:999px;background:' + c + ';' + activeStyle + '"></button>'
        );
      }).join('');

      var body =
        '<div style="display:flex;align-items:center;gap:14px;">' +
        preview +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
        '<label class="btn btn-sm btn-secondary" style="cursor:pointer;">Змінити фото<input type="file" accept="image/*" class="sr-only" data-photo-upload="1" /></label>' +
        (draft.avatarPhoto ? '<button type="button" class="btn btn-sm btn-link-muted" data-photo-clear="1">Прибрати</button>' : '') +
        '</div>' +
        '<div style="display:flex;gap:6px;">' + swatchesHtml + '</div>' +
        '</div>' +
        '</div>' +
        '<div class="field">' +
        '<label class="field-label" for="edit-prof-name">Ім\'я *</label>' +
        '<input id="edit-prof-name" class="input' + (err ? ' is-invalid' : '') + '" type="text" value="' + esc(draft.name) + '" />' +
        (err ? '<span class="field-error">' + esc(err) + '</span>' : '') +
        '</div>' +
        '<div class="field">' +
        '<label class="field-label" for="edit-prof-bio">Коротке біо</label>' +
        '<input id="edit-prof-bio" class="input" type="text" value="' + esc(draft.bio) + '" />' +
        '</div>' +
        renderInterestsEditorHtml(draft.interests);

      var footer =
        '<button type="button" class="btn btn-secondary" data-modal-close="1">Скасувати</button>' +
        '<button type="button" class="btn btn-primary" data-edit-prof-save="1">Зберегти</button>';

      renderModalShell('Редагування профілю', body, footer);
      var root = modalRoot();
      var nameEl = root.querySelector('#edit-prof-name');
      var bioEl = root.querySelector('#edit-prof-bio');
      nameEl.addEventListener('input', function () { draft.name = nameEl.value; });
      bioEl.addEventListener('input', function () { draft.bio = bioEl.value; });

      root.querySelectorAll('[data-swatch]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          draft.avatarPhoto = null;
          draft.avatarColor = btn.getAttribute('data-swatch');
          render();
        });
      });

      var fileEl = root.querySelector('[data-photo-upload="1"]');
      if (fileEl) {
        fileEl.addEventListener('change', function () {
          if (fileEl.files && fileEl.files[0]) {
            resizeImageFile(fileEl.files[0], function (dataUrl) {
              draft.avatarPhoto = dataUrl;
              render();
            });
          }
        });
      }
      var clearEl = root.querySelector('[data-photo-clear="1"]');
      if (clearEl) {
        clearEl.addEventListener('click', function () {
          draft.avatarPhoto = null;
          render();
        });
      }

      bindInterestsEditor(root, draft.interests, render);

      root.querySelector('[data-edit-prof-save="1"]').addEventListener('click', function () {
        if (!draft.name.trim()) {
          err = 'Ім\'я не може бути порожнім';
          render();
          return;
        }
        Huddle.Store.updateProfile(draft);
        closeModal();
        Huddle.UI.showToast('Профіль оновлено');
        if (onSaved) onSaved();
      });
    }

    render();
  }

  Huddle.Modals = {
    close: closeModal,
    openFilterSheet: openFilterSheet,
    openAuthModal: openAuthModal,
    openParticipantsSheet: openParticipantsSheet,
    openCancelModal: openCancelModal,
    openSummarySheet: openSummarySheet,
    openEditProfileModal: openEditProfileModal
  };
})(window);
