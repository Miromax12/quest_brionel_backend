-- =============================================
-- BRIONEL Quest Platform - Initial Schema
-- Migration 001: Core Tables
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- СПРАВОЧНИКИ (Reference Tables)
-- =============================================

-- Уровни статусов пользователей
CREATE TABLE status_levels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    min_xp INT NOT NULL DEFAULT 0,
    emoji VARCHAR(10),
    privileges TEXT,
    order_index INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Бейджи (достижения)
CREATE TABLE badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    condition_type VARCHAR(50) NOT NULL, -- 'missions_completed', 'xp_earned', 'streak_days', etc.
    condition_value INT NOT NULL DEFAULT 1,
    xp_reward INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Типы ежедневных заданий
CREATE TABLE daily_task_types (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    xp_reward INT NOT NULL DEFAULT 10,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ПРОФИЛИ ПОЛЬЗОВАТЕЛЕЙ
-- =============================================

-- Расширение auth.users
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(100),
    full_name VARCHAR(255),
    avatar_url TEXT,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin', 'moderator')),
    total_xp INT DEFAULT 0,
    coins INT DEFAULT 100,
    streak_days INT DEFAULT 0,
    last_active_date DATE DEFAULT CURRENT_DATE,
    is_returning BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Индекс для лидерборда
CREATE INDEX idx_profiles_total_xp ON profiles(total_xp DESC);
CREATE INDEX idx_profiles_role ON profiles(role);

-- =============================================
-- ИВЕНТЫ И КВЕСТЫ (Admin-managed)
-- =============================================

-- Ивенты/Курсы
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    is_public BOOLEAN DEFAULT TRUE,
    max_participants INT,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_events_active ON events(is_active, is_public);
CREATE INDEX idx_events_dates ON events(start_date, end_date);

-- Квесты (Миссии)
CREATE TABLE quests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    week_number INT NOT NULL CHECK (week_number >= 1 AND week_number <= 10),
    order_index INT NOT NULL DEFAULT 0,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    xp_reward INT NOT NULL DEFAULT 50,
    coin_reward INT DEFAULT 0,
    requires_proof BOOLEAN DEFAULT TRUE,
    proof_type VARCHAR(50) DEFAULT 'link' CHECK (proof_type IN ('link', 'image', 'text', 'none')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_quests_event ON quests(event_id, week_number, order_index);

-- Призы для ивентов
CREATE TABLE prizes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    rank_from INT NOT NULL,
    rank_to INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    gradient_class VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_prizes_event ON prizes(event_id, rank_from);

-- =============================================
-- ДАННЫЕ ПОЛЬЗОВАТЕЛЕЙ
-- =============================================

-- Участие в ивентах
CREATE TABLE user_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    event_xp INT DEFAULT 0,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    agreement_accepted BOOLEAN DEFAULT FALSE,
    UNIQUE(user_id, event_id)
);

CREATE INDEX idx_user_events_user ON user_events(user_id);
CREATE INDEX idx_user_events_event ON user_events(event_id, event_xp DESC);

-- Прогресс выполнения квестов
CREATE TABLE user_quests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    quest_id UUID NOT NULL REFERENCES quests(id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ DEFAULT NOW(),
    proof_url TEXT,
    proof_text TEXT,
    xp_earned INT NOT NULL DEFAULT 0,
    coins_earned INT DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    verified_by UUID REFERENCES profiles(id),
    verified_at TIMESTAMPTZ,
    UNIQUE(user_id, quest_id)
);

CREATE INDEX idx_user_quests_user ON user_quests(user_id);
CREATE INDEX idx_user_quests_quest ON user_quests(quest_id);

-- Бейджи пользователей
CREATE TABLE user_badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
    earned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, badge_id)
);

CREATE INDEX idx_user_badges_user ON user_badges(user_id);

-- Ежедневные задания пользователей
CREATE TABLE user_daily_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    task_type_id UUID NOT NULL REFERENCES daily_task_types(id) ON DELETE CASCADE,
    completed_date DATE NOT NULL DEFAULT CURRENT_DATE,
    xp_earned INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, task_type_id, completed_date)
);

CREATE INDEX idx_user_daily_tasks_user_date ON user_daily_tasks(user_id, completed_date);

-- Состояние виртуального кота
CREATE TABLE cat_state (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    level INT DEFAULT 1,
    xp INT DEFAULT 0,
    coins INT DEFAULT 100,
    health INT DEFAULT 80 CHECK (health >= 0 AND health <= 100),
    energy INT DEFAULT 90 CHECK (energy >= 0 AND energy <= 100),
    mood INT DEFAULT 70 CHECK (mood >= 0 AND mood <= 100),
    knowledge INT DEFAULT 40 CHECK (knowledge >= 0 AND knowledge <= 100),
    motivation INT DEFAULT 60 CHECK (motivation >= 0 AND motivation <= 100),
    last_interaction TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ТРИГГЕРЫ
-- =============================================

-- Функция обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггеры для updated_at
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at
    BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_quests_updated_at
    BEFORE UPDATE ON quests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cat_state_updated_at
    BEFORE UPDATE ON cat_state
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- ФУНКЦИЯ: Создание профиля при регистрации
-- =============================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Создаем профиль
    INSERT INTO profiles (id, username, full_name, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
    );

    -- Создаем состояние кота
    INSERT INTO cat_state (user_id)
    VALUES (NEW.id);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Триггер на создание пользователя
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =============================================
-- ФУНКЦИЯ: Начисление XP и обновление статистики
-- =============================================

CREATE OR REPLACE FUNCTION add_user_xp(
    p_user_id UUID,
    p_xp_amount INT,
    p_event_id UUID DEFAULT NULL
)
RETURNS void AS $$
BEGIN
    -- Обновляем общий XP профиля
    UPDATE profiles
    SET
        total_xp = total_xp + p_xp_amount,
        coins = coins + FLOOR(p_xp_amount * 0.1)::INT, -- 10% от XP в монеты
        last_active_date = CURRENT_DATE,
        updated_at = NOW()
    WHERE id = p_user_id;

    -- Если указан ивент, обновляем XP в ивенте
    IF p_event_id IS NOT NULL THEN
        UPDATE user_events
        SET event_xp = event_xp + p_xp_amount
        WHERE user_id = p_user_id AND event_id = p_event_id;
    END IF;

    -- Обновляем XP кота (50% от полученного)
    UPDATE cat_state
    SET
        xp = xp + FLOOR(p_xp_amount * 0.5)::INT,
        updated_at = NOW()
    WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- ФУНКЦИЯ: Получение лидерборда
-- =============================================

CREATE OR REPLACE FUNCTION get_leaderboard(
    p_event_id UUID DEFAULT NULL,
    p_limit INT DEFAULT 50
)
RETURNS TABLE (
    rank BIGINT,
    user_id UUID,
    username VARCHAR,
    avatar_url TEXT,
    xp INT,
    streak_days INT
) AS $$
BEGIN
    IF p_event_id IS NULL THEN
        -- Глобальный лидерборд
        RETURN QUERY
        SELECT
            ROW_NUMBER() OVER (ORDER BY p.total_xp DESC) as rank,
            p.id as user_id,
            p.username,
            p.avatar_url,
            p.total_xp as xp,
            p.streak_days
        FROM profiles p
        ORDER BY p.total_xp DESC
        LIMIT p_limit;
    ELSE
        -- Лидерборд ивента
        RETURN QUERY
        SELECT
            ROW_NUMBER() OVER (ORDER BY ue.event_xp DESC) as rank,
            p.id as user_id,
            p.username,
            p.avatar_url,
            ue.event_xp as xp,
            p.streak_days
        FROM user_events ue
        JOIN profiles p ON p.id = ue.user_id
        WHERE ue.event_id = p_event_id
        ORDER BY ue.event_xp DESC
        LIMIT p_limit;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- ФУНКЦИЯ: Проверка и выдача бейджей
-- =============================================

CREATE OR REPLACE FUNCTION check_and_award_badges(p_user_id UUID)
RETURNS TABLE (badge_code VARCHAR, badge_title VARCHAR) AS $$
DECLARE
    v_total_xp INT;
    v_missions_completed INT;
    v_streak_days INT;
    v_badge RECORD;
BEGIN
    -- Получаем статистику пользователя
    SELECT total_xp, streak_days INTO v_total_xp, v_streak_days
    FROM profiles WHERE id = p_user_id;

    SELECT COUNT(*) INTO v_missions_completed
    FROM user_quests WHERE user_id = p_user_id;

    -- Проверяем каждый бейдж
    FOR v_badge IN SELECT * FROM badges LOOP
        -- Пропускаем если уже есть
        IF EXISTS (SELECT 1 FROM user_badges WHERE user_id = p_user_id AND badge_id = v_badge.id) THEN
            CONTINUE;
        END IF;

        -- Проверяем условие
        IF (v_badge.condition_type = 'missions_completed' AND v_missions_completed >= v_badge.condition_value) OR
           (v_badge.condition_type = 'xp_earned' AND v_total_xp >= v_badge.condition_value) OR
           (v_badge.condition_type = 'streak_days' AND v_streak_days >= v_badge.condition_value) THEN

            -- Выдаем бейдж
            INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id);

            -- Начисляем бонус XP
            IF v_badge.xp_reward > 0 THEN
                PERFORM add_user_xp(p_user_id, v_badge.xp_reward);
            END IF;

            -- Возвращаем информацию о полученном бейдже
            badge_code := v_badge.code;
            badge_title := v_badge.title;
            RETURN NEXT;
        END IF;
    END LOOP;

    RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
