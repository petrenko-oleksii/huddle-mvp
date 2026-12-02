(function (global) {
  'use strict';

  var Huddle = global.Huddle || (global.Huddle = {});

  function toLocalDateStr(dateObj) {
    var y = dateObj.getFullYear();
    var m = String(dateObj.getMonth() + 1).padStart(2, '0');
    var d = String(dateObj.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function offsetDays(days) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return toLocalDateStr(d);
  }

  function nearestSaturday() {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    var day = d.getDay(); // 0=Sun..6=Sat
    var diff = day === 0 ? 6 : (6 - day);
    if (diff === 0) diff = 0; // today is Saturday
    d.setDate(d.getDate() + diff);
    return toLocalDateStr(d);
  }

  Huddle.CATEGORIES = ['Настілки', 'Прогулянка', 'Спорт', 'Кіно', 'Вечірка', 'Інше'];

  Huddle.AVATAR_COLORS = [
    '#FFE156',
    '#C8FCE3',
    '#DCEEFF',
    '#EFEFFF',
    '#FFE6D1',
    '#F5ECFF'
  ];

  Huddle.buildSeedData = function () {
    var today = offsetDays(0);
    var tomorrow = offsetDays(1);
    var saturday = nearestSaturday();
    var yesterday = offsetDays(-1);

    var users = {
      user_alex: {
        id: 'user_alex',
        name: 'Олексій',
        email: 'alex@kpi.ua',
        bio: '2 курс КПІ, шукаю спокійні вечірні зустрічі в гуртожитку та настолки без галасу.',
        interests: ['Настілки', 'Прогулянка', 'Кіно'],
        avatarColor: '#FFE156',
        avatarPhoto: null
      },
      user_maria: {
        id: 'user_maria',
        name: 'Марія',
        email: 'maria@kpi.ua',
        bio: 'ФІОТ 1 курс. Люблю вечірні прогулянки парком КПІ, каву й легкі кооперативні ігри.',
        interests: ['Прогулянка', 'Настілки'],
        avatarColor: '#C8FCE3',
        avatarPhoto: null
      },
      user_dmytro: {
        id: 'user_dmytro',
        name: 'Дмитро',
        email: 'dmytro@kpi.ua',
        bio: 'Збираю людей пограти у волейбол або в Catan після пар. 8 гуртожиток.',
        interests: ['Спорт', 'Настілки'],
        avatarColor: '#DCEEFF',
        avatarPhoto: null
      },
      user_ivan: {
        id: 'user_ivan',
        name: 'Іван',
        email: 'ivan@kpi.ua',
        bio: 'На онлайн-навчанні, приїжджаю на кампус на вихідні та вечори.',
        interests: ['Кіно', 'Настілки', 'Спорт'],
        avatarColor: '#EFEFFF',
        avatarPhoto: null
      },
      user_sofia: {
        id: 'user_sofia',
        name: 'Софія',
        email: 'sofia@kpi.ua',
        bio: 'Організовую кіновечори в 16 гуртожитку. Завжди рада новачкам.',
        interests: ['Кіно', 'Вечірка'],
        avatarColor: '#FFE6D1',
        avatarPhoto: null
      },
      user_taras: {
        id: 'user_taras',
        name: 'Тарас',
        email: 'taras@kpi.ua',
        bio: '3 курс, проводжу вечори Мафії у Вежі та граю в баскетбол.',
        interests: ['Вечірка', 'Спорт'],
        avatarColor: '#F5ECFF',
        avatarPhoto: null
      }
    };

    var activities = [
      {
        id: 'act-1',
        title: 'Настілка Catan для новачків',
        category: 'Настілки',
        description: 'Спокійна вечірня гра в холі, правила поясню за 10 хв перед стартом. Чай і печиво вітаються, можна приєднуватись самому без компанії.',
        date: today,
        time: '19:00',
        durationHours: 2,
        durationLabel: '~2 год',
        location: 'Гуртожиток №8, хол 3 пов.',
        organizerId: 'user_alex',
        initialCount: 1,
        minParticipants: 4,
        maxParticipants: 6,
        participantIds: ['user_maria', 'user_dmytro'],
        status: 'active',
        cancelReason: null,
        summary: null,
        messages: [
          {
            id: 'msg-1',
            type: 'system',
            authorId: null,
            text: 'Олексій оновив локацію (хол, 3 пов.)',
            time: '17:40'
          },
          {
            id: 'msg-2',
            type: 'user',
            authorId: 'user_alex',
            text: 'Візьміть, будь ласка, воду або чай, гра вже на столі.',
            time: '18:15'
          },
          {
            id: 'msg-3',
            type: 'user',
            authorId: 'user_maria',
            text: 'Супер, буду рівно о 19:00!',
            time: '18:22'
          }
        ]
      },
      {
        id: 'act-2',
        title: 'Вечірня прогулянка парком КПІ',
        category: 'Прогулянка',
        description: 'Спокійний маршрут від центрального входу до Поляни й назад за кавою. Без швидкого темпу, просто подихати повітрям після пар.',
        date: today,
        time: '20:30',
        durationHours: 1.5,
        durationLabel: '~1,5 год',
        location: 'Парк КПІ, центральний вхід',
        organizerId: 'user_maria',
        initialCount: 2,
        minParticipants: null,
        maxParticipants: 4,
        participantIds: ['user_ivan'],
        status: 'active',
        cancelReason: null,
        summary: null,
        messages: [
          {
            id: 'msg-4',
            type: 'user',
            authorId: 'user_maria',
            text: 'Ідемо вдвох із подругою, будемо раді ще одному-двом людям.',
            time: '16:10'
          }
        ]
      },
      {
        id: 'act-3',
        title: 'Волейбол на майданчику',
        category: 'Спорт',
        description: 'Любительський вечірній волейбол, рівень будь-який. М\'яч і сітка вже є, головне зручне взуття.',
        date: tomorrow,
        time: '18:00',
        durationHours: 2,
        durationLabel: '~2 год',
        location: 'Спорткомплекс КПІ, майданчик №2',
        organizerId: 'user_dmytro',
        initialCount: 4,
        minParticipants: 6,
        maxParticipants: 8,
        participantIds: ['user_maria', 'user_ivan', 'user_sofia', 'user_taras'],
        status: 'active',
        cancelReason: null,
        summary: null,
        messages: [
          {
            id: 'msg-5',
            type: 'user',
            authorId: 'user_dmytro',
            text: 'Команда повністю зібрана, зустрічаємось за 10 хв біля входу.',
            time: '15:30'
          }
        ]
      },
      {
        id: 'act-4',
        title: 'Кіновечір у холі: Дюна',
        category: 'Кіно',
        description: 'Дивимось першу частину на проєкторі з українським дубляжем. Приносьте пледи або снеки за бажанням.',
        date: tomorrow,
        time: '20:00',
        durationHours: 3,
        durationLabel: '~3+ год',
        location: 'Гуртожиток №16, коворкінг',
        organizerId: 'user_sofia',
        initialCount: 2,
        minParticipants: 4,
        maxParticipants: 10,
        participantIds: ['user_ivan', 'user_taras'],
        status: 'active',
        cancelReason: null,
        summary: null,
        messages: [
          {
            id: 'msg-6',
            type: 'user',
            authorId: 'user_sofia',
            text: 'Проєктор і колонка вже підключені, чекаємо на всіх о 20:00.',
            time: '14:20'
          }
        ]
      },
      {
        id: 'act-5',
        title: 'Велика гра в Мафію',
        category: 'Вечірка',
        description: 'Класична Мафія в теплій компанії. Можна приходити новачкам — ведучий пояснить ролі перед першим колом.',
        date: saturday,
        time: '18:30',
        durationHours: 2,
        durationLabel: '~2 год',
        location: 'Простір Вежа КПІ',
        organizerId: 'user_taras',
        initialCount: 3,
        minParticipants: 6,
        maxParticipants: null,
        participantIds: ['user_maria', 'user_sofia'],
        status: 'active',
        cancelReason: null,
        summary: null,
        messages: [
          {
            id: 'msg-7',
            type: 'user',
            authorId: 'user_taras',
            text: 'Картки вже є, збираємося на другому поверсі Вежі.',
            time: '12:45'
          }
        ]
      },
      {
        id: 'act-6',
        title: 'Вечірня кава та Alias у гуртожитку',
        category: 'Настілки',
        description: 'Коротка вечірня партія в Alias на 2 команди після пар.',
        date: yesterday,
        time: '20:00',
        durationHours: 1,
        durationLabel: '~1 год',
        location: 'Гуртожиток №8, хол 3 пов.',
        organizerId: 'user_alex',
        initialCount: 1,
        minParticipants: 4,
        maxParticipants: 4,
        participantIds: ['user_maria', 'user_dmytro', 'user_ivan'],
        status: 'active',
        cancelReason: null,
        summary: null,
        messages: [
          {
            id: 'msg-8',
            type: 'user',
            authorId: 'user_alex',
            text: 'Дякую всім за гру, було дуже весело!',
            time: '21:15'
          }
        ]
      }
    ];

    return {
      version: 1,
      currentUserId: null,
      users: users,
      activities: activities
    };
  };

  Huddle.DateUtils = {
    today: function () { return offsetDays(0); },
    tomorrow: function () { return offsetDays(1); },
    toLocalDateStr: toLocalDateStr,
    isWeekendInUpcomingWeek: function (dateStr) {
      var today = offsetDays(0);
      var maxDate = offsetDays(7);
      if (dateStr < today || dateStr > maxDate) return false;
      var parts = dateStr.split('-');
      var dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      var day = dt.getDay();
      return day === 0 || day === 6;
    }
  };
})(window);
