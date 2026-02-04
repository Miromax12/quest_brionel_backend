# BRIONEL Quest Platform - Backend Architecture Plan

## Обзор

Backend построен на **Supabase** (PostgreSQL + Auth + Realtime + Storage).

---

## 1. Структура базы данных

### 1.1 Таблицы администратора

```
events              - Ивенты/курсы
quests              - Квесты (миссии) для ивентов
prizes              - Призы для ивентов
admin_users         - Админы (через роль в profiles)
```

### 1.2 Таблицы пользователей

```
profiles            - Профили (расширение auth.users)
user_events         - Участие в ивентах
user_quests         - Прогресс выполнения квестов
user_badges         - Заработанные бейджи
user_daily_tasks    - Ежедневные задания
cat_state           - Состояние виртуального кота
```

### 1.3 Справочники

```
badges              - Определения бейджей
status_levels       - Уровни статусов
daily_task_types    - Типы ежедневных заданий
```

---

## 2. Детальная схема таблиц

### events (Ивенты/Курсы)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| title | varchar(255) | Название |
| description | text | Описание |
| image_url | text | Изображение |
| start_date | timestamp | Начало |
| end_date | timestamp | Конец |
| is_active | boolean | Активен ли |
| is_public | boolean | Публичный (виден всем) |
| created_by | uuid | FK → profiles |
| created_at | timestamp | Дата создания |
| updated_at | timestamp | Дата обновления |

### quests (Квесты/Миссии)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| event_id | uuid | FK → events |
| week_number | int | Номер недели (1-6) |
| order_index | int | Порядок в неделе |
| title | varchar(255) | Название |
| description | text | Описание задания |
| xp_reward | int | Награда XP |
| coin_reward | int | Награда монет |
| requires_proof | boolean | Требует подтверждения |
| proof_type | varchar(50) | 'link' / 'image' / 'text' |
| is_active | boolean | Активен |
| created_at | timestamp | Дата создания |

### prizes (Призы)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| event_id | uuid | FK → events |
| rank_from | int | От места |
| rank_to | int | До места |
| title | varchar(255) | Название |
| description | text | Описание |
| image_url | text | Изображение |
| gradient_class | varchar(100) | CSS класс градиента |

### profiles (Профили пользователей)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK, FK → auth.users |
| username | varchar(100) | Имя пользователя |
| full_name | varchar(255) | Полное имя |
| avatar_url | text | Аватар |
| role | varchar(20) | 'user' / 'admin' |
| total_xp | int | Общий XP |
| coins | int | Монеты |
| streak_days | int | Дни подряд |
| last_active_date | date | Последняя активность |
| is_returning | boolean | Вернувшийся пользователь |
| created_at | timestamp | Регистрация |
| updated_at | timestamp | Обновление |

### user_events (Участие в ивентах)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| user_id | uuid | FK → profiles |
| event_id | uuid | FK → events |
| event_xp | int | XP в этом ивенте |
| joined_at | timestamp | Дата вступления |
| agreement_accepted | boolean | Принял соглашение |

### user_quests (Прогресс квестов)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| user_id | uuid | FK → profiles |
| quest_id | uuid | FK → quests |
| completed_at | timestamp | Дата выполнения |
| proof_url | text | Ссылка-подтверждение |
| proof_text | text | Текст-подтверждение |
| xp_earned | int | Полученный XP |
| is_verified | boolean | Проверено админом |

### user_badges (Бейджи пользователей)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| user_id | uuid | FK → profiles |
| badge_id | uuid | FK → badges |
| earned_at | timestamp | Дата получения |

### cat_state (Состояние кота)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| user_id | uuid | FK → profiles, UNIQUE |
| level | int | Уровень кота |
| xp | int | XP кота |
| coins | int | Монеты кота |
| health | int | Здоровье (0-100) |
| energy | int | Энергия (0-100) |
| mood | int | Настроение (0-100) |
| knowledge | int | Знания (0-100) |
| motivation | int | Мотивация (0-100) |
| last_interaction | timestamp | Последнее взаимодействие |

### badges (Справочник бейджей)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| code | varchar(50) | Уникальный код |
| title | varchar(100) | Название |
| description | text | Описание |
| icon | varchar(50) | Иконка/эмодзи |
| condition_type | varchar(50) | Тип условия |
| condition_value | int | Значение условия |
| xp_reward | int | Бонус XP |

### status_levels (Уровни статусов)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| name | varchar(100) | Название |
| min_xp | int | Минимальный XP |
| emoji | varchar(10) | Эмодзи |
| privileges | text | Описание привилегий |
| order_index | int | Порядок |

### daily_task_types (Типы ежедневных заданий)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| code | varchar(50) | Код задания |
| title | varchar(255) | Название |
| description | text | Описание |
| xp_reward | int | Награда XP |
| is_active | boolean | Активно |

### user_daily_tasks (Ежедневные задания пользователей)
| Поле | Тип | Описание |
|------|-----|----------|
| id | uuid | PK |
| user_id | uuid | FK → profiles |
| task_type_id | uuid | FK → daily_task_types |
| completed_date | date | Дата выполнения |
| created_at | timestamp | Создано |

---

## 3. Row Level Security (RLS) Политики

### profiles
- SELECT: Все видят все профили (для лидерборда)
- UPDATE: Только свой профиль
- INSERT: Через триггер при регистрации

### user_events, user_quests, user_badges, cat_state
- SELECT: Только свои данные
- INSERT/UPDATE/DELETE: Только свои данные

### events, quests, prizes
- SELECT: Все (если is_active = true)
- INSERT/UPDATE/DELETE: Только админы

### badges, status_levels, daily_task_types
- SELECT: Все
- INSERT/UPDATE/DELETE: Только админы

---

## 4. API Endpoints (через Supabase Client)

### Авторизация
```
POST /auth/signup     - Регистрация
POST /auth/signin     - Вход
POST /auth/signout    - Выход
GET  /auth/user       - Текущий пользователь
```

### Профиль
```
GET  /profiles/:id           - Получить профиль
PUT  /profiles/:id           - Обновить профиль
GET  /profiles/leaderboard   - Лидерборд
```

### Ивенты
```
GET  /events                 - Список ивентов
GET  /events/:id             - Детали ивента
POST /events/:id/join        - Присоединиться
GET  /events/:id/quests      - Квесты ивента
GET  /events/:id/leaderboard - Лидерборд ивента
```

### Квесты
```
GET  /quests/:id             - Детали квеста
POST /quests/:id/complete    - Выполнить квест
```

### Админ (требует role = 'admin')
```
POST   /admin/events         - Создать ивент
PUT    /admin/events/:id     - Обновить ивент
DELETE /admin/events/:id     - Удалить ивент
POST   /admin/quests         - Создать квест
PUT    /admin/quests/:id     - Обновить квест
DELETE /admin/quests/:id     - Удалить квест
```

---

## 5. Структура файлов проекта

```
/quest
├── index.html                 # Основное приложение
├── admin.html                 # Админ панель (новый)
├── netlify.toml
├── netlify/functions/
│   └── gemini.js
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_rls_policies.sql
│   │   ├── 003_seed_data.sql
│   │   └── 004_functions.sql
│   └── config.toml
├── js/
│   ├── supabase.js           # Supabase клиент
│   ├── auth.js               # Авторизация
│   ├── api.js                # API функции
│   └── admin.js              # Админ функции
├── css/
│   └── admin.css             # Стили админки
└── img/
    └── ...
```

---

## 6. Порядок реализации

### Фаза 1: База данных (День 1)
1. ✅ Создать проект в Supabase
2. [ ] Применить миграцию 001_initial_schema.sql
3. [ ] Применить миграцию 002_rls_policies.sql
4. [ ] Заполнить справочники (badges, status_levels)

### Фаза 2: Авторизация (День 1-2)
1. [ ] Настроить Supabase Auth
2. [ ] Создать UI для входа/регистрации
3. [ ] Интегрировать в index.html
4. [ ] Создать профиль при регистрации (триггер)

### Фаза 3: Админ панель (День 2-3)
1. [ ] Создать admin.html
2. [ ] CRUD для events
3. [ ] CRUD для quests
4. [ ] Защита роутов (проверка role = 'admin')

### Фаза 4: Личный кабинет (День 3-4)
1. [ ] Синхронизация профиля с БД
2. [ ] Загрузка квестов из БД
3. [ ] Сохранение прогресса в БД
4. [ ] Участие в ивентах

### Фаза 5: Рейтинги и бейджи (День 4-5)
1. [ ] Realtime лидерборд
2. [ ] Автоматическое начисление бейджей
3. [ ] История достижений

---

## 7. Переменные окружения

```env
# Netlify / .env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIs... (только для серверных функций)
GEMINI_API_KEY=AIza...
```

---

## 8. Supabase Dashboard URLs

После создания проекта:
- **Dashboard**: https://supabase.com/dashboard/project/YOUR_PROJECT
- **SQL Editor**: для запуска миграций
- **Auth**: настройка провайдеров
- **Table Editor**: просмотр данных
- **API Docs**: автогенерированная документация
