-- =============================================
-- BRIONEL Quest Platform - RLS Policies
-- Migration 002: Row Level Security
-- =============================================

-- Включаем RLS для всех таблиц
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE prizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_daily_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE cat_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_task_types ENABLE ROW LEVEL SECURITY;

-- =============================================
-- HELPER: Функция проверки админа
-- =============================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
        AND role IN ('admin', 'moderator')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- PROFILES
-- =============================================

-- Все могут видеть профили (для лидерборда)
CREATE POLICY "profiles_select_all"
    ON profiles FOR SELECT
    USING (true);

-- Пользователи могут обновлять только свой профиль
CREATE POLICY "profiles_update_own"
    ON profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Профиль создается триггером, но разрешаем insert для триггера
CREATE POLICY "profiles_insert_own"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- =============================================
-- EVENTS (Ивенты)
-- =============================================

-- Все видят активные публичные ивенты
CREATE POLICY "events_select_public"
    ON events FOR SELECT
    USING (is_active = true AND is_public = true);

-- Админы видят все ивенты
CREATE POLICY "events_select_admin"
    ON events FOR SELECT
    USING (is_admin());

-- Только админы могут создавать ивенты
CREATE POLICY "events_insert_admin"
    ON events FOR INSERT
    WITH CHECK (is_admin());

-- Только админы могут обновлять ивенты
CREATE POLICY "events_update_admin"
    ON events FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- Только админы могут удалять ивенты
CREATE POLICY "events_delete_admin"
    ON events FOR DELETE
    USING (is_admin());

-- =============================================
-- QUESTS (Квесты)
-- =============================================

-- Все видят активные квесты активных ивентов
CREATE POLICY "quests_select_active"
    ON quests FOR SELECT
    USING (
        is_active = true
        AND EXISTS (
            SELECT 1 FROM events
            WHERE events.id = quests.event_id
            AND events.is_active = true
        )
    );

-- Админы видят все квесты
CREATE POLICY "quests_select_admin"
    ON quests FOR SELECT
    USING (is_admin());

-- Только админы могут создавать квесты
CREATE POLICY "quests_insert_admin"
    ON quests FOR INSERT
    WITH CHECK (is_admin());

-- Только админы могут обновлять квесты
CREATE POLICY "quests_update_admin"
    ON quests FOR UPDATE
    USING (is_admin())
    WITH CHECK (is_admin());

-- Только админы могут удалять квесты
CREATE POLICY "quests_delete_admin"
    ON quests FOR DELETE
    USING (is_admin());

-- =============================================
-- PRIZES (Призы)
-- =============================================

-- Все видят призы активных ивентов
CREATE POLICY "prizes_select_active"
    ON prizes FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM events
            WHERE events.id = prizes.event_id
            AND events.is_active = true
        )
    );

-- Админы могут управлять призами
CREATE POLICY "prizes_admin_all"
    ON prizes FOR ALL
    USING (is_admin())
    WITH CHECK (is_admin());

-- =============================================
-- USER_EVENTS (Участие в ивентах)
-- =============================================

-- Пользователи видят свое участие
CREATE POLICY "user_events_select_own"
    ON user_events FOR SELECT
    USING (auth.uid() = user_id);

-- Все видят участников ивента (для лидерборда)
CREATE POLICY "user_events_select_event"
    ON user_events FOR SELECT
    USING (true);

-- Пользователи могут присоединяться к ивентам
CREATE POLICY "user_events_insert_own"
    ON user_events FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Пользователи могут обновлять свое участие
CREATE POLICY "user_events_update_own"
    ON user_events FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- =============================================
-- USER_QUESTS (Прогресс квестов)
-- =============================================

-- Пользователи видят свой прогресс
CREATE POLICY "user_quests_select_own"
    ON user_quests FOR SELECT
    USING (auth.uid() = user_id);

-- Админы видят весь прогресс (для верификации)
CREATE POLICY "user_quests_select_admin"
    ON user_quests FOR SELECT
    USING (is_admin());

-- Пользователи могут выполнять квесты
CREATE POLICY "user_quests_insert_own"
    ON user_quests FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Пользователи могут обновлять свой прогресс
CREATE POLICY "user_quests_update_own"
    ON user_quests FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Админы могут верифицировать
CREATE POLICY "user_quests_update_admin"
    ON user_quests FOR UPDATE
    USING (is_admin());

-- =============================================
-- USER_BADGES (Бейджи пользователей)
-- =============================================

-- Пользователи видят свои бейджи
CREATE POLICY "user_badges_select_own"
    ON user_badges FOR SELECT
    USING (auth.uid() = user_id);

-- Все видят бейджи других (для профилей)
CREATE POLICY "user_badges_select_all"
    ON user_badges FOR SELECT
    USING (true);

-- Бейджи выдаются функцией (SECURITY DEFINER)
-- Но разрешаем insert для функции
CREATE POLICY "user_badges_insert_system"
    ON user_badges FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- =============================================
-- USER_DAILY_TASKS (Ежедневные задания)
-- =============================================

-- Пользователи видят свои задания
CREATE POLICY "user_daily_tasks_select_own"
    ON user_daily_tasks FOR SELECT
    USING (auth.uid() = user_id);

-- Пользователи могут выполнять задания
CREATE POLICY "user_daily_tasks_insert_own"
    ON user_daily_tasks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- =============================================
-- CAT_STATE (Состояние кота)
-- =============================================

-- Пользователи видят только своего кота
CREATE POLICY "cat_state_select_own"
    ON cat_state FOR SELECT
    USING (auth.uid() = user_id);

-- Кот создается триггером
CREATE POLICY "cat_state_insert_own"
    ON cat_state FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Пользователи могут обновлять своего кота
CREATE POLICY "cat_state_update_own"
    ON cat_state FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- =============================================
-- СПРАВОЧНИКИ (Read-only для всех)
-- =============================================

-- Badges - все читают, админы пишут
CREATE POLICY "badges_select_all"
    ON badges FOR SELECT
    USING (true);

CREATE POLICY "badges_admin_write"
    ON badges FOR ALL
    USING (is_admin())
    WITH CHECK (is_admin());

-- Status Levels - все читают, админы пишут
CREATE POLICY "status_levels_select_all"
    ON status_levels FOR SELECT
    USING (true);

CREATE POLICY "status_levels_admin_write"
    ON status_levels FOR ALL
    USING (is_admin())
    WITH CHECK (is_admin());

-- Daily Task Types - все читают, админы пишут
CREATE POLICY "daily_task_types_select_all"
    ON daily_task_types FOR SELECT
    USING (true);

CREATE POLICY "daily_task_types_admin_write"
    ON daily_task_types FOR ALL
    USING (is_admin())
    WITH CHECK (is_admin());
