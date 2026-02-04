/**
 * BRIONEL Quest Platform - Supabase Client
 * Инициализация и конфигурация Supabase
 */

// Supabase Configuration
const SUPABASE_URL = 'https://raeedvrwieqtecojqiqv.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJhZWVkdnJ3aWVxdGVjb2pxaXF2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxMTkzOTMsImV4cCI6MjA4NTY5NTM5M30.KZWOU3aux8US3Qq1uemU0eBwa-VG8lfcKbEHZdJj-sY';

// Supabase Client instance (renamed to avoid conflict with SDK)
let supabaseClient = null;

/**
 * Инициализация Supabase клиента
 */
function initSupabase() {
    // Если уже инициализирован — вернуть существующий
    if (supabaseClient) {
        return supabaseClient;
    }

    // SDK загружается как window.supabase.createClient
    if (typeof window.supabase === 'undefined' || typeof window.supabase.createClient !== 'function') {
        console.error('Supabase SDK не загружен. Добавьте CDN скрипт в HTML.');
        return null;
    }

    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('Supabase клиент инициализирован');
    return supabaseClient;
}

/**
 * Получить текущего пользователя
 */
async function getCurrentUser() {
    if (!supabaseClient) return null;

    const { data: { user }, error } = await supabaseClient.auth.getUser();
    if (error) {
        console.error('Ошибка получения пользователя:', error);
        return null;
    }
    return user;
}

/**
 * Получить сессию
 */
async function getSession() {
    if (!supabaseClient) return null;

    const { data: { session }, error } = await supabaseClient.auth.getSession();
    if (error) {
        console.error('Ошибка получения сессии:', error);
        return null;
    }
    return session;
}

/**
 * Подписка на изменения авторизации
 */
function onAuthStateChange(callback) {
    if (!supabaseClient) return null;

    return supabaseClient.auth.onAuthStateChange((event, session) => {
        console.log('Auth event:', event);
        callback(event, session);
    });
}

/**
 * Проверка инициализации
 */
function isSupabaseReady() {
    return supabaseClient !== null;
}

/**
 * Получить клиент (для прямых запросов)
 */
function getSupabaseClient() {
    return supabaseClient;
}

// Экспорт для использования в других модулях
window.SupabaseClient = {
    init: initSupabase,
    getClient: getSupabaseClient,
    getCurrentUser,
    getSession,
    onAuthStateChange,
    isReady: isSupabaseReady
};
