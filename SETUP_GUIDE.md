# BRIONEL Quest Platform - Инструкция по настройке Supabase

## 1. Создание проекта в Supabase

1. Перейдите на [supabase.com](https://supabase.com)
2. Войдите или создайте аккаунт
3. Нажмите **New Project**
4. Заполните:
   - **Name**: `brionel-quest`
   - **Database Password**: сохраните надежно!
   - **Region**: выберите ближайший (например, Frankfurt)
5. Нажмите **Create new project**
6. Дождитесь создания (1-2 минуты)

## 2. Получение API ключей

После создания проекта:

1. Перейдите в **Settings** → **API**
2. Скопируйте:
   - **Project URL** (например: `https://xxxxx.supabase.co`)
   - **anon public** key (начинается с `eyJ...`)

3. Откройте файл `js/supabase.js` и замените:
```javascript
const SUPABASE_URL = 'https://xxxxx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIs...';
```

## 3. Применение миграций

### Вариант A: Через SQL Editor (рекомендуется)

1. В Supabase Dashboard перейдите в **SQL Editor**
2. Нажмите **New query**
3. Скопируйте содержимое файла `supabase/migrations/001_initial_schema.sql`
4. Нажмите **Run** (или Ctrl+Enter)
5. Повторите для:
   - `002_rls_policies.sql`
   - `003_seed_data.sql`

### Вариант B: Через Supabase CLI

```bash
# Установка CLI
npm install -g supabase

# Авторизация
supabase login

# Линковка проекта
supabase link --project-ref YOUR_PROJECT_REF

# Применение миграций
supabase db push
```

## 4. Настройка Auth

1. В Dashboard перейдите в **Authentication** → **Providers**
2. **Email** уже включен по умолчанию
3. Для демо можно отключить email confirmation:
   - **Authentication** → **Settings**
   - **Enable email confirmations** → OFF

### Опционально: OAuth провайдеры

Если хотите вход через Google/Facebook:

1. **Authentication** → **Providers**
2. Включите нужный провайдер
3. Настройте Client ID и Secret из консоли провайдера

## 5. Создание первого админа

После регистрации первого пользователя, сделайте его админом:

1. **SQL Editor** → **New query**
2. Выполните:
```sql
-- Замените email на свой
UPDATE profiles
SET role = 'admin'
WHERE id = (
    SELECT id FROM auth.users
    WHERE email = 'your-email@example.com'
);
```

## 6. Добавление Supabase в HTML

В `index.html` добавьте перед закрывающим `</body>`:

```html
<!-- Supabase SDK -->
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

<!-- Наши модули -->
<script src="js/supabase.js"></script>
<script src="js/auth.js"></script>
<script src="js/api.js"></script>

<script>
    // Инициализация при загрузке
    document.addEventListener('DOMContentLoaded', async () => {
        // Инициализируем Supabase
        SupabaseClient.init();

        // Подписываемся на изменения авторизации
        SupabaseClient.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN') {
                console.log('Пользователь вошел:', session.user.email);
                // Загрузить данные пользователя
            } else if (event === 'SIGNED_OUT') {
                console.log('Пользователь вышел');
                // Показать форму входа
            }
        });

        // Проверяем авторизацию
        const user = await Auth.getUser();
        if (user) {
            console.log('Авторизован как:', user.email);
        } else {
            console.log('Не авторизован');
        }
    });
</script>
```

## 7. Переменные окружения для Netlify

В Netlify Dashboard → Site Settings → Environment Variables добавьте:

```
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
```

## 8. Проверка работы

### Тест подключения к БД:

Откройте консоль браузера и выполните:

```javascript
// Проверка подключения
const events = await API.getEvents();
console.log('Events:', events);

// Проверка статусов
const levels = await API.getStatusLevels();
console.log('Status levels:', levels);

// Проверка бейджей
const badges = await API.getAllBadges();
console.log('Badges:', badges);
```

### Тест авторизации:

```javascript
// Регистрация
try {
    const result = await Auth.signUp('test@example.com', 'password123', {
        username: 'testuser',
        full_name: 'Test User'
    });
    console.log('Registered:', result);
} catch (e) {
    console.error('Error:', e.message);
}

// Вход
try {
    const result = await Auth.signIn('test@example.com', 'password123');
    console.log('Logged in:', result);
} catch (e) {
    console.error('Error:', e.message);
}

// Профиль
const profile = await Auth.getProfile();
console.log('Profile:', profile);
```

## 9. Структура проекта после настройки

```
/quest
├── index.html              # Основное приложение
├── admin.html              # Админ панель (создать)
├── BACKEND_PLAN.md         # План архитектуры
├── SETUP_GUIDE.md          # Эта инструкция
├── netlify.toml
├── netlify/functions/
│   └── gemini.js
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql
│       ├── 002_rls_policies.sql
│       └── 003_seed_data.sql
├── js/
│   ├── supabase.js         # Supabase клиент
│   ├── auth.js             # Авторизация
│   ├── api.js              # API функции
│   └── admin.js            # Админ функции
└── img/
```

## 10. Следующие шаги

1. ✅ Настроить Supabase проект
2. ✅ Применить миграции
3. ⬜ Создать UI для входа/регистрации
4. ⬜ Интегрировать API с существующим фронтендом
5. ⬜ Создать админ панель
6. ⬜ Заменить localStorage на Supabase
7. ⬜ Добавить realtime лидерборд

## Полезные ссылки

- [Supabase Docs](https://supabase.com/docs)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Realtime](https://supabase.com/docs/guides/realtime)
