/**
 * BRIONEL Quest Platform - API Module
 * Функции для работы с данными через Supabase
 */

const API = {
    // =============================================
    // EVENTS (Ивенты)
    // =============================================

    /**
     * Получить список активных ивентов
     */
    async getEvents() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('events')
            .select('*')
            .eq('is_active', true)
            .eq('is_public', true)
            .order('start_date', { ascending: false });

        if (error) {
            console.error('Ошибка получения ивентов:', error);
            return [];
        }
        return data;
    },

    /**
     * Получить ивент по ID
     */
    async getEvent(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return null;

        const { data, error } = await supabase
            .from('events')
            .select('*')
            .eq('id', eventId)
            .single();

        if (error) {
            console.error('Ошибка получения ивента:', error);
            return null;
        }
        return data;
    },

    /**
     * Присоединиться к ивенту
     */
    async joinEvent(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const user = await Auth.getUser();
        if (!user) throw new Error('Пользователь не авторизован');

        const { data, error } = await supabase
            .from('user_events')
            .insert({
                user_id: user.id,
                event_id: eventId,
                agreement_accepted: true
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                // Уже участвует
                return { alreadyJoined: true };
            }
            throw error;
        }
        return data;
    },

    /**
     * Получить ивенты пользователя
     */
    async getUserEvents() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const user = await Auth.getUser();
        if (!user) return [];

        const { data, error } = await supabase
            .from('user_events')
            .select(`
                *,
                event:events(*)
            `)
            .eq('user_id', user.id);

        if (error) {
            console.error('Ошибка получения ивентов пользователя:', error);
            return [];
        }
        return data;
    },

    /**
     * Проверить, подписан ли пользователь на ивент
     */
    async isUserJoinedEvent(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return false;

        const user = await Auth.getUser();
        if (!user) return false;

        const { data, error } = await supabase
            .from('user_events')
            .select('id')
            .eq('user_id', user.id)
            .eq('event_id', eventId)
            .single();

        if (error) {
            // PGRST116 = no rows found - это нормально, просто не подписан
            if (error.code !== 'PGRST116') {
                console.error('Ошибка проверки подписки:', error);
            }
            return false;
        }
        return !!data;
    },

    // =============================================
    // QUESTS (Квесты)
    // =============================================

    /**
     * Получить квесты ивента
     */
    async getQuests(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('quests')
            .select('*')
            .eq('event_id', eventId)
            .eq('is_active', true)
            .order('week_number')
            .order('order_index');

        if (error) {
            console.error('Ошибка получения квестов:', error);
            return [];
        }
        return data;
    },

    /**
     * Получить прогресс квестов пользователя
     */
    async getUserQuestProgress(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const user = await Auth.getUser();
        if (!user) return [];

        const { data, error } = await supabase
            .from('user_quests')
            .select(`
                *,
                quest:quests!inner(*)
            `)
            .eq('user_id', user.id)
            .eq('quest.event_id', eventId);

        if (error) {
            console.error('Ошибка получения прогресса:', error);
            return [];
        }
        return data;
    },

    /**
     * Выполнить квест
     */
    async completeQuest(questId, proofUrl = null, proofText = null) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const user = await Auth.getUser();
        if (!user) throw new Error('Пользователь не авторизован');

        // Получаем информацию о квесте
        const { data: quest, error: questError } = await supabase
            .from('quests')
            .select('*, event:events(id)')
            .eq('id', questId)
            .single();

        if (questError) throw questError;

        // Записываем выполнение
        const { data, error } = await supabase
            .from('user_quests')
            .insert({
                user_id: user.id,
                quest_id: questId,
                proof_url: proofUrl,
                proof_text: proofText,
                xp_earned: quest.xp_reward,
                coins_earned: quest.coin_reward || 0
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                throw new Error('Квест уже выполнен');
            }
            throw error;
        }

        // Начисляем XP через RPC функцию
        await supabase.rpc('add_user_xp', {
            p_user_id: user.id,
            p_xp_amount: quest.xp_reward,
            p_event_id: quest.event.id
        });

        // Проверяем бейджи
        await supabase.rpc('check_and_award_badges', {
            p_user_id: user.id
        });

        return data;
    },

    // =============================================
    // LEADERBOARD (Рейтинг)
    // =============================================

    /**
     * Получить глобальный лидерборд
     */
    async getGlobalLeaderboard(limit = 50) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase.rpc('get_leaderboard', {
            p_event_id: null,
            p_limit: limit
        });

        if (error) {
            console.error('Ошибка получения лидерборда:', error);
            return [];
        }
        return data;
    },

    /**
     * Получить лидерборд ивента
     */
    async getEventLeaderboard(eventId, limit = 50) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase.rpc('get_leaderboard', {
            p_event_id: eventId,
            p_limit: limit
        });

        if (error) {
            console.error('Ошибка получения лидерборда ивента:', error);
            return [];
        }
        return data;
    },

    /**
     * Получить позицию пользователя в рейтинге
     */
    async getUserRank(eventId = null) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return null;

        const user = await Auth.getUser();
        if (!user) return null;

        const leaderboard = eventId
            ? await this.getEventLeaderboard(eventId, 1000)
            : await this.getGlobalLeaderboard(1000);

        const userEntry = leaderboard.find(entry => entry.user_id === user.id);
        return userEntry ? userEntry.rank : null;
    },

    // =============================================
    // BADGES (Бейджи)
    // =============================================

    /**
     * Получить все бейджи
     */
    async getAllBadges() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('badges')
            .select('*')
            .order('condition_value');

        if (error) {
            console.error('Ошибка получения бейджей:', error);
            return [];
        }
        return data;
    },

    /**
     * Получить бейджи пользователя
     */
    async getUserBadges() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const user = await Auth.getUser();
        if (!user) return [];

        const { data, error } = await supabase
            .from('user_badges')
            .select(`
                *,
                badge:badges(*)
            `)
            .eq('user_id', user.id);

        if (error) {
            console.error('Ошибка получения бейджей пользователя:', error);
            return [];
        }
        return data;
    },

    // =============================================
    // CAT (Виртуальный питомец)
    // =============================================

    /**
     * Получить состояние кота
     */
    async getCatState() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return null;

        const user = await Auth.getUser();
        if (!user) return null;

        const { data, error } = await supabase
            .from('cat_state')
            .select('*')
            .eq('user_id', user.id)
            .single();

        if (error) {
            console.error('Ошибка получения состояния кота:', error);
            return null;
        }
        return data;
    },

    /**
     * Обновить состояние кота
     */
    async updateCatState(updates) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const user = await Auth.getUser();
        if (!user) throw new Error('Пользователь не авторизован');

        const { data, error } = await supabase
            .from('cat_state')
            .update({
                ...updates,
                last_interaction: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
            .eq('user_id', user.id)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    // =============================================
    // DAILY TASKS (Ежедневные задания)
    // =============================================

    /**
     * Получить типы ежедневных заданий
     */
    async getDailyTaskTypes() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('daily_task_types')
            .select('*')
            .eq('is_active', true);

        if (error) {
            console.error('Ошибка получения типов заданий:', error);
            return [];
        }
        return data;
    },

    /**
     * Получить выполненные сегодня задания
     */
    async getTodayCompletedTasks() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const user = await Auth.getUser();
        if (!user) return [];

        const today = new Date().toISOString().split('T')[0];

        const { data, error } = await supabase
            .from('user_daily_tasks')
            .select('*')
            .eq('user_id', user.id)
            .eq('completed_date', today);

        if (error) {
            console.error('Ошибка получения выполненных заданий:', error);
            return [];
        }
        return data;
    },

    /**
     * Выполнить ежедневное задание
     */
    async completeDailyTask(taskTypeId, xpReward) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const user = await Auth.getUser();
        if (!user) throw new Error('Пользователь не авторизован');

        const today = new Date().toISOString().split('T')[0];

        const { data, error } = await supabase
            .from('user_daily_tasks')
            .insert({
                user_id: user.id,
                task_type_id: taskTypeId,
                completed_date: today,
                xp_earned: xpReward
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                throw new Error('Задание уже выполнено сегодня');
            }
            throw error;
        }

        // Начисляем XP
        await supabase.rpc('add_user_xp', {
            p_user_id: user.id,
            p_xp_amount: xpReward,
            p_event_id: null
        });

        return data;
    },

    // =============================================
    // PRIZES (Призы)
    // =============================================

    /**
     * Получить призы ивента
     */
    async getEventPrizes(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('prizes')
            .select('*')
            .eq('event_id', eventId)
            .order('rank_from');

        if (error) {
            console.error('Ошибка получения призов:', error);
            return [];
        }
        return data;
    },

    // =============================================
    // STATUS LEVELS (Уровни статусов)
    // =============================================

    /**
     * Получить все уровни статусов
     */
    async getStatusLevels() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('status_levels')
            .select('*')
            .order('order_index');

        if (error) {
            console.error('Ошибка получения статусов:', error);
            return [];
        }
        return data;
    },

    /**
     * Получить текущий статус пользователя
     */
    async getUserStatus() {
        const profile = await Auth.getProfile();
        if (!profile) return null;

        const levels = await this.getStatusLevels();
        if (!levels.length) return null;

        // Находим подходящий уровень
        let currentLevel = levels[0];
        for (const level of levels) {
            if (profile.total_xp >= level.min_xp) {
                currentLevel = level;
            } else {
                break;
            }
        }

        return currentLevel;
    },

    // =============================================
    // REALTIME SUBSCRIPTIONS
    // =============================================

    /**
     * Подписка на изменения лидерборда
     */
    subscribeToLeaderboard(eventId, callback) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return null;

        const channel = supabase
            .channel('leaderboard-changes')
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: eventId ? 'user_events' : 'profiles'
                },
                (payload) => {
                    callback(payload);
                }
            )
            .subscribe();

        return channel;
    },

    /**
     * Отписка от канала
     */
    unsubscribe(channel) {
        const supabase = SupabaseClient.getClient();
        if (supabase && channel) {
            supabase.removeChannel(channel);
        }
    }
};

// Экспорт
window.API = API;
