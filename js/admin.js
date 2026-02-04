/**
 * BRIONEL Quest Platform - Admin Module
 * Функции для админ панели
 */

const AdminAPI = {
    // =============================================
    // EVENTS MANAGEMENT
    // =============================================

    /**
     * Получить все ивенты (включая неактивные)
     */
    async getAllEvents() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('events')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Ошибка получения ивентов:', error);
            return [];
        }
        return data;
    },

    /**
     * Создать ивент
     */
    async createEvent(eventData) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const user = await Auth.getUser();
        if (!user) throw new Error('Не авторизован');

        const { data, error } = await supabase
            .from('events')
            .insert({
                ...eventData,
                created_by: user.id
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Обновить ивент
     */
    async updateEvent(eventId, updates) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('events')
            .update({
                ...updates,
                updated_at: new Date().toISOString()
            })
            .eq('id', eventId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Удалить ивент
     */
    async deleteEvent(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { error } = await supabase
            .from('events')
            .delete()
            .eq('id', eventId);

        if (error) throw error;
    },

    // =============================================
    // QUESTS MANAGEMENT
    // =============================================

    /**
     * Получить все квесты ивента (включая неактивные)
     */
    async getAllQuests(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('quests')
            .select('*')
            .eq('event_id', eventId)
            .order('week_number')
            .order('order_index');

        if (error) {
            console.error('Ошибка получения квестов:', error);
            return [];
        }
        return data;
    },

    /**
     * Создать квест
     */
    async createQuest(questData) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('quests')
            .insert(questData)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Создать несколько квестов
     */
    async createQuests(questsData) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('quests')
            .insert(questsData)
            .select();

        if (error) throw error;
        return data;
    },

    /**
     * Обновить квест
     */
    async updateQuest(questId, updates) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('quests')
            .update({
                ...updates,
                updated_at: new Date().toISOString()
            })
            .eq('id', questId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Удалить квест
     */
    async deleteQuest(questId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { error } = await supabase
            .from('quests')
            .delete()
            .eq('id', questId);

        if (error) throw error;
    },

    /**
     * Изменить порядок квестов
     */
    async reorderQuests(questOrders) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        // questOrders = [{ id: 'uuid', order_index: 1 }, ...]
        for (const item of questOrders) {
            await supabase
                .from('quests')
                .update({ order_index: item.order_index })
                .eq('id', item.id);
        }
    },

    // =============================================
    // PRIZES MANAGEMENT
    // =============================================

    /**
     * Получить все призы ивента
     */
    async getAllPrizes(eventId) {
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

    /**
     * Создать приз
     */
    async createPrize(prizeData) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('prizes')
            .insert(prizeData)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Обновить приз
     */
    async updatePrize(prizeId, updates) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('prizes')
            .update(updates)
            .eq('id', prizeId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Удалить приз
     */
    async deletePrize(prizeId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { error } = await supabase
            .from('prizes')
            .delete()
            .eq('id', prizeId);

        if (error) throw error;
    },

    // =============================================
    // USERS MANAGEMENT
    // =============================================

    /**
     * Получить всех пользователей
     */
    async getAllUsers() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Ошибка получения пользователей:', error);
            return [];
        }
        return data;
    },

    /**
     * Получить участников ивента
     */
    async getEventParticipants(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        const { data, error } = await supabase
            .from('user_events')
            .select(`
                *,
                profile:profiles(*)
            `)
            .eq('event_id', eventId)
            .order('event_xp', { ascending: false });

        if (error) {
            console.error('Ошибка получения участников:', error);
            return [];
        }
        return data;
    },

    /**
     * Изменить роль пользователя
     */
    async updateUserRole(userId, role) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('profiles')
            .update({ role })
            .eq('id', userId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    // =============================================
    // QUEST VERIFICATION
    // =============================================

    /**
     * Получить непроверенные квесты
     */
    async getUnverifiedQuests(eventId = null) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return [];

        let query = supabase
            .from('user_quests')
            .select(`
                *,
                user:profiles(id, username, avatar_url),
                quest:quests(*, event:events(id, title))
            `)
            .eq('is_verified', false)
            .order('completed_at', { ascending: true });

        if (eventId) {
            query = query.eq('quest.event_id', eventId);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Ошибка получения непроверенных квестов:', error);
            return [];
        }
        return data;
    },

    /**
     * Верифицировать выполнение квеста
     */
    async verifyQuest(userQuestId, approved = true) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const user = await Auth.getUser();
        if (!user) throw new Error('Не авторизован');

        const { data, error } = await supabase
            .from('user_quests')
            .update({
                is_verified: approved,
                verified_by: user.id,
                verified_at: new Date().toISOString()
            })
            .eq('id', userQuestId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    // =============================================
    // BADGES MANAGEMENT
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
     * Создать бейдж
     */
    async createBadge(badgeData) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('badges')
            .insert(badgeData)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Обновить бейдж
     */
    async updateBadge(badgeId, updates) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('badges')
            .update(updates)
            .eq('id', badgeId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Удалить бейдж
     */
    async deleteBadge(badgeId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { error } = await supabase
            .from('badges')
            .delete()
            .eq('id', badgeId);

        if (error) throw error;
    },

    /**
     * Вручную выдать бейдж пользователю
     */
    async awardBadge(userId, badgeId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase
            .from('user_badges')
            .insert({
                user_id: userId,
                badge_id: badgeId
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                throw new Error('Бейдж уже выдан этому пользователю');
            }
            throw error;
        }
        return data;
    },

    // =============================================
    // STATISTICS
    // =============================================

    /**
     * Получить статистику ивента
     */
    async getEventStats(eventId) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return null;

        // Количество участников
        const { count: participantsCount } = await supabase
            .from('user_events')
            .select('*', { count: 'exact', head: true })
            .eq('event_id', eventId);

        // Количество квестов
        const { count: questsCount } = await supabase
            .from('quests')
            .select('*', { count: 'exact', head: true })
            .eq('event_id', eventId)
            .eq('is_active', true);

        // Количество выполненных квестов
        const { count: completedQuestsCount } = await supabase
            .from('user_quests')
            .select('*, quest:quests!inner(*)', { count: 'exact', head: true })
            .eq('quest.event_id', eventId);

        // Средний XP
        const { data: avgData } = await supabase
            .from('user_events')
            .select('event_xp')
            .eq('event_id', eventId);

        const avgXp = avgData?.length
            ? Math.round(avgData.reduce((sum, u) => sum + u.event_xp, 0) / avgData.length)
            : 0;

        return {
            participants: participantsCount || 0,
            quests: questsCount || 0,
            completedQuests: completedQuestsCount || 0,
            averageXp: avgXp
        };
    },

    /**
     * Получить общую статистику платформы
     */
    async getPlatformStats() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return null;

        const { count: usersCount } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true });

        const { count: eventsCount } = await supabase
            .from('events')
            .select('*', { count: 'exact', head: true })
            .eq('is_active', true);

        const { count: questsCompleted } = await supabase
            .from('user_quests')
            .select('*', { count: 'exact', head: true });

        const { count: badgesAwarded } = await supabase
            .from('user_badges')
            .select('*', { count: 'exact', head: true });

        return {
            totalUsers: usersCount || 0,
            activeEvents: eventsCount || 0,
            questsCompleted: questsCompleted || 0,
            badgesAwarded: badgesAwarded || 0
        };
    }
};

// Экспорт
window.AdminAPI = AdminAPI;
