(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});
  var STORAGE_KEY = 'huddle_mvp_v1';
  var state = null;

  function save() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota errors in private browsing
    }
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && parsed.users && parsed.activities) {
          return parsed;
        }
      }
    } catch (e) {
      // Fallback to seed
    }
    return null;
  }

  function nowHHMM() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function parseMinutes(hhmm) {
    var parts = String(hhmm || '19:00').split(':');
    return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
  }

  function getDeterministicColor(name) {
    var colors = Huddle.AVATAR_COLORS;
    var sum = 0;
    var str = String(name || 'H');
    for (var i = 0; i < str.length; i++) {
      sum += str.charCodeAt(i);
    }
    return colors[sum % colors.length];
  }

  function getInitials(name) {
    var clean = String(name || '').trim();
    if (!clean) return 'Г';
    var parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  function getParticipantCount(act) {
    if (!act) return 0;
    return (act.initialCount || 1) + (act.participantIds ? act.participantIds.length : 0);
  }

  function isPastActivity(act) {
    if (!act) return false;
    var today = Huddle.DateUtils.today();
    return act.date < today;
  }

  function getActivityStatus(act) {
    if (!act) return 'unknown';
    if (act.status === 'canceled') return 'canceled';
    if (act.status === 'archived') return 'archived';
    if (isPastActivity(act)) return 'finished';
    if (act.maxParticipants && getParticipantCount(act) >= act.maxParticipants) return 'full';
    return 'open';
  }

  function getTargetSize(act) {
    var count = getParticipantCount(act);
    return act.maxParticipants || act.minParticipants || count;
  }

  function matchesGroupSize(act, sizeRanges) {
    if (!sizeRanges || sizeRanges.length === 0) return true;
    var target = getTargetSize(act);
    return sizeRanges.some(function (range) {
      if (range === 'small') return target >= 2 && target <= 4;
      if (range === 'medium') return target >= 5 && target <= 8;
      if (range === 'large') return target >= 9;
      return true;
    });
  }

  function matchesDateFilter(act, filters) {
    if (filters.customDate) {
      return act.date === filters.customDate;
    }
    if (!filters.datePreset) return true;
    var today = Huddle.DateUtils.today();
    var tomorrow = Huddle.DateUtils.tomorrow();
    if (filters.datePreset === 'today') return act.date === today;
    if (filters.datePreset === 'tomorrow') return act.date === tomorrow;
    if (filters.datePreset === 'weekend') return Huddle.DateUtils.isWeekendInUpcomingWeek(act.date);
    return true;
  }

  Huddle.Store = {
    init: function () {
      state = load();
      if (!state) {
        state = Huddle.buildSeedData();
        save();
      }
      return state;
    },

    getState: function () {
      if (!state) this.init();
      return state;
    },

    resetDemoData: function () {
      state = Huddle.buildSeedData();
      save();
      return state;
    },

    getInitials: getInitials,
    getDeterministicColor: getDeterministicColor,
    getParticipantCount: getParticipantCount,
    getActivityStatus: getActivityStatus,
    isPastActivity: isPastActivity,

    getCurrentUser: function () {
      var s = this.getState();
      if (!s.currentUserId) return null;
      return s.users[s.currentUserId] || null;
    },

    getUserById: function (id) {
      return this.getState().users[id] || null;
    },

    loginAsGoogleDemo: function () {
      var s = this.getState();
      s.currentUserId = 'user_alex';
      save();
      return s.users.user_alex;
    },

    findUserByEmail: function (email) {
      var norm = String(email || '').trim().toLowerCase();
      if (!norm) return null;
      var users = this.getState().users;
      var keys = Object.keys(users);
      for (var i = 0; i < keys.length; i++) {
        if ((users[keys[i]].email || '').toLowerCase() === norm) {
          return users[keys[i]];
        }
      }
      return null;
    },

    loginExistingEmail: function (email) {
      var found = this.findUserByEmail(email);
      if (!found) return null;
      this.getState().currentUserId = found.id;
      save();
      return found;
    },

    registerNewUser: function (payload) {
      var s = this.getState();
      var id = 'user_' + Date.now();
      var user = {
        id: id,
        name: String(payload.name || '').trim(),
        email: String(payload.email || '').trim().toLowerCase(),
        bio: String(payload.bio || '').trim(),
        interests: Array.isArray(payload.interests) ? payload.interests.slice() : [],
        avatarColor: payload.avatarColor || getDeterministicColor(payload.name),
        avatarPhoto: payload.avatarPhoto || null
      };
      s.users[id] = user;
      s.currentUserId = id;
      save();
      return user;
    },

    updateProfile: function (patch) {
      var user = this.getCurrentUser();
      if (!user) return null;
      if (typeof patch.name === 'string') user.name = patch.name.trim();
      if (typeof patch.bio === 'string') user.bio = patch.bio.trim();
      if (Array.isArray(patch.interests)) user.interests = patch.interests.slice();
      if (patch.avatarColor) user.avatarColor = patch.avatarColor;
      if (patch.avatarPhoto !== undefined) user.avatarPhoto = patch.avatarPhoto;
      save();
      return user;
    },

    logout: function () {
      this.getState().currentUserId = null;
      save();
    },

    getTotalActiveFeedCount: function () {
      var today = Huddle.DateUtils.today();
      return this.getState().activities.filter(function (act) {
        return act.status === 'active' && act.date >= today;
      }).length;
    },

    getFeedActivities: function (filters) {
      var today = Huddle.DateUtils.today();
      var f = filters || {};
      return this.getState().activities
        .filter(function (act) {
          if (act.status !== 'active' || act.date < today) return false;
          if (f.categories && f.categories.length > 0 && f.categories.indexOf(act.category) === -1) {
            return false;
          }
          if (!matchesDateFilter(act, f)) return false;
          if (!matchesGroupSize(act, f.sizes)) return false;
          return true;
        })
        .slice()
        .sort(function (a, b) {
          var ka = a.date + 'T' + a.time;
          var kb = b.date + 'T' + b.time;
          return ka < kb ? -1 : ka > kb ? 1 : 0;
        });
    },

    getActivityById: function (id) {
      var list = this.getState().activities;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
      return null;
    },

    isOrganizer: function (act, userId) {
      return Boolean(act && userId && act.organizerId === userId);
    },

    isParticipant: function (act, userId) {
      if (!act || !userId) return false;
      return act.organizerId === userId || (act.participantIds && act.participantIds.indexOf(userId) !== -1);
    },

    findTimeOverlaps: function (targetAct, userId) {
      if (!targetAct || !userId) return [];
      var tStart = parseMinutes(targetAct.time);
      var tEnd = tStart + (Number(targetAct.durationHours) || 2) * 60;
      var self = this;
      return this.getState().activities.filter(function (other) {
        if (other.id === targetAct.id) return false;
        if (other.status !== 'active') return false;
        if (other.date !== targetAct.date) return false;
        if (!self.isParticipant(other, userId)) return false;
        var oStart = parseMinutes(other.time);
        var oEnd = oStart + (Number(other.durationHours) || 2) * 60;
        return tStart < oEnd && oStart < tEnd;
      });
    },

    joinActivity: function (actId) {
      var user = this.getCurrentUser();
      var act = this.getActivityById(actId);
      if (!user || !act) return { ok: false, error: 'Не вдалося долучитись' };
      if (act.status !== 'active' || isPastActivity(act)) {
        return { ok: false, error: 'Активність уже недоступна' };
      }
      if (this.isParticipant(act, user.id)) return { ok: true, act: act };
      if (act.maxParticipants && getParticipantCount(act) >= act.maxParticipants) {
        return { ok: false, error: 'Усі місця вже зайняті' };
      }
      act.participantIds.push(user.id);
      save();
      return { ok: true, act: act };
    },

    leaveActivity: function (actId) {
      var user = this.getCurrentUser();
      var act = this.getActivityById(actId);
      if (!user || !act || act.organizerId === user.id) return false;
      var idx = act.participantIds.indexOf(user.id);
      if (idx !== -1) {
        act.participantIds.splice(idx, 1);
        save();
        return true;
      }
      return false;
    },

    createActivity: function (data) {
      var user = this.getCurrentUser();
      if (!user) return null;
      var durMap = { '~1 год': 1, '~2 год': 2, '~3+ год': 3 };
      var durHours = data.durationHours ? Number(data.durationHours) : (durMap[data.durationLabel] || 2);
      var durLabel = data.durationLabel || ('~' + String(durHours).replace('.', ',') + ' год');
      var cat = data.category || 'Інше';
      var customCat = (cat === 'Інше' && data.customCategory) ? String(data.customCategory).trim() : '';
      var act = {
        id: 'act-' + Date.now(),
        title: String(data.title || '').trim(),
        category: cat,
        customCategory: customCat,
        description: String(data.description || '').trim(),
        date: data.date,
        time: data.time,
        durationLabel: durLabel,
        durationHours: durHours,
        location: String(data.location || '').trim(),
        organizerId: user.id,
        initialCount: Math.max(1, parseInt(data.initialCount, 10) || 1),
        minParticipants: data.minParticipants ? parseInt(data.minParticipants, 10) : null,
        maxParticipants: data.maxParticipants ? parseInt(data.maxParticipants, 10) : null,
        participantIds: [],
        status: 'active',
        cancelReason: null,
        summary: null,
        messages: []
      };
      this.getState().activities.unshift(act);
      save();
      return act;
    },

    updateActivity: function (actId, data) {
      var user = this.getCurrentUser();
      var act = this.getActivityById(actId);
      if (!user || !act || act.organizerId !== user.id) return { ok: false, error: 'Немає доступу' };

      var nextInitial = Math.max(1, parseInt(data.initialCount, 10) || 1);
      var newTotal = nextInitial + act.participantIds.length;
      var nextMax = data.maxParticipants ? parseInt(data.maxParticipants, 10) : null;
      if (nextMax !== null && nextMax < newTotal) {
        return {
          ok: false,
          error: 'Максимум місць не може бути меншим за вже набраних учасників (' + newTotal + ')'
        };
      }

      var timeChanged = act.date !== data.date || act.time !== data.time;
      var locChanged = act.location !== String(data.location || '').trim();
      var durMap = { '~1 год': 1, '~2 год': 2, '~3+ год': 3 };
      var durHours = data.durationHours ? Number(data.durationHours) : (durMap[data.durationLabel] || 2);
      var durLabel = data.durationLabel || ('~' + String(durHours).replace('.', ',') + ' год');
      var cat = data.category || act.category;

      act.title = String(data.title || '').trim();
      act.category = cat;
      act.customCategory = (cat === 'Інше' && data.customCategory) ? String(data.customCategory).trim() : '';
      act.description = String(data.description || '').trim();
      act.date = data.date;
      act.time = data.time;
      act.durationLabel = durLabel;
      act.durationHours = durHours;
      act.location = String(data.location || '').trim();
      act.initialCount = nextInitial;
      act.minParticipants = data.minParticipants ? parseInt(data.minParticipants, 10) : null;
      act.maxParticipants = nextMax;

      if (timeChanged || locChanged) {
        var what = [];
        if (timeChanged) what.push('час (' + act.date + ', ' + act.time + ')');
        if (locChanged) what.push('локацію (' + act.location + ')');
        act.messages.push({
          id: 'msg-' + Date.now(),
          type: 'system',
          authorId: null,
          text: user.name + ' оновив ' + what.join(' та '),
          time: nowHHMM()
        });
      }

      save();
      return { ok: true, act: act };
    },

    cancelActivity: function (actId, reason) {
      var s = this.getState();
      var user = this.getCurrentUser();
      var act = this.getActivityById(actId);
      if (!user || !act || act.organizerId !== user.id) return { ok: false };

      if (act.participantIds.length === 0) {
        s.activities = s.activities.filter(function (item) { return item.id !== actId; });
        save();
        return { ok: true, mode: 'deleted' };
      }

      act.status = 'canceled';
      act.cancelReason = String(reason || '').trim();
      act.messages.push({
        id: 'msg-' + Date.now(),
        type: 'system',
        authorId: null,
        text: user.name + ' скасував активність: «' + act.cancelReason + '»',
        time: nowHHMM()
      });
      save();
      return { ok: true, mode: 'soft-canceled' };
    },

    addMessage: function (actId, text) {
      var user = this.getCurrentUser();
      var act = this.getActivityById(actId);
      var clean = String(text || '').trim();
      if (!user || !act || !clean) return null;
      var msg = {
        id: 'msg-' + Date.now(),
        type: 'user',
        authorId: user.id,
        text: clean,
        time: nowHHMM()
      };
      act.messages.push(msg);
      save();
      return msg;
    },

    submitSummary: function (actId, payload) {
      var user = this.getCurrentUser();
      var act = this.getActivityById(actId);
      if (!user || !act || act.organizerId !== user.id) return false;
      var totalTracked = act.participantIds.length + 1;
      var attendedIds = Array.isArray(payload.attendedIds) ? payload.attendedIds : [];
      var attendedCount = attendedIds.length + 1; // + organizer
      act.status = 'archived';
      act.summary = {
        attendedIds: attendedIds,
        attendedCount: attendedCount,
        totalTracked: totalTracked,
        impression: payload.impression || 'Чудово',
        note: String(payload.note || '').trim(),
        savedAt: nowHHMM()
      };
      save();
      return true;
    },

    getUserActivities: function (userId) {
      var self = this;
      var all = this.getState().activities;
      var planned = [];
      var created = [];
      var archive = [];

      all.forEach(function (act) {
        var st = getActivityStatus(act);
        if (act.organizerId === userId) {
          if (st === 'archived' || st === 'canceled') {
            archive.push(act);
          } else {
            created.push(act);
          }
        } else if (self.isParticipant(act, userId)) {
          if (st === 'archived' || st === 'canceled' || st === 'finished') {
            archive.push(act);
          } else {
            planned.push(act);
          }
        }
      });

      return { planned: planned, created: created, archive: archive };
    }
  };
})(window);
