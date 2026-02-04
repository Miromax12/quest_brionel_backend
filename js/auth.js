/**
 * BRIONEL Quest Platform - Authentication Module
 * Авторизация через Supabase Auth
 */

const Auth = {
    /**
     * Регистрация нового пользователя
     */
    async signUp(email, password, metadata = {}) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    username: metadata.username || email.split('@')[0],
                    full_name: metadata.full_name || ''
                }
            }
        });

        if (error) throw error;
        return data;
    },

    /**
     * Вход пользователя
     */
    async signIn(email, password) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;
        return data;
    },

    /**
     * Выход пользователя
     */
    async signOut() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { error } = await supabase.auth.signOut();
        if (error) throw error;

        // Очищаем локальное состояние
        localStorage.removeItem('brionel_quest_state');
    },

    /**
     * Сброс пароля (отправка email)
     */
    async resetPassword(email) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '/reset-password'
        });

        if (error) throw error;
        return data;
    },

    /**
     * Обновление пароля
     */
    async updatePassword(newPassword) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const { data, error } = await supabase.auth.updateUser({
            password: newPassword
        });

        if (error) throw error;
        return data;
    },

    /**
     * Получить текущего пользователя
     */
    async getUser() {
        return await SupabaseClient.getCurrentUser();
    },

    /**
     * Проверка авторизации
     */
    async isAuthenticated() {
        const user = await this.getUser();
        return user !== null;
    },

    /**
     * Получить профиль пользователя
     */
    async getProfile() {
        const supabase = SupabaseClient.getClient();
        if (!supabase) return null;

        const user = await this.getUser();
        if (!user) return null;

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (error) {
            console.error('Ошибка получения профиля:', error);
            return null;
        }

        return data;
    },

    /**
     * Обновить профиль
     */
    async updateProfile(updates) {
        const supabase = SupabaseClient.getClient();
        if (!supabase) throw new Error('Supabase не инициализирован');

        const user = await this.getUser();
        if (!user) throw new Error('Пользователь не авторизован');

        const { data, error } = await supabase
            .from('profiles')
            .update({
                ...updates,
                updated_at: new Date().toISOString()
            })
            .eq('id', user.id)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Проверка роли админа
     */
    async isAdmin() {
        const profile = await this.getProfile();
        return profile && (profile.role === 'admin' || profile.role === 'moderator');
    }
};

// Экспорт
window.Auth = Auth;
