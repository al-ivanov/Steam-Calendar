// ========================================
// UTILITIES - Утилиты Steam Calendar
// ========================================

/**
 * Экранирует специальные символы для ICS формата
 * @param {string} text - Текст для экранирования
 * @returns {string} - Экранированный текст
 */
export function escapeICS(text) {
    if (!text) return '';
    return text
        .replace(/\\/g, '\\\\')
        .replace(/,/g, '\\,')
        .replace(/;/g, '\\;')
        .replace(/\r?\n/g, '\\n');
}

/**
 * Экранирует HTML для безопасного отображения
 * @param {string} text - Текст для экранирования
 * @returns {string} - Экранированный HTML
 */
export function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Форматирует дату в ICS формате (YYYYMMDDTHHMMSSZ)
 * @param {Date} date - Дата для форматирования
 * @returns {string} - ИС-форматированная дата
 */
export function formatICSDate(date) {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/**
 * Форматирует дату для input datetime-local (YYYY-MM-DDTHH:MM)
 * @param {Date} date - Дата для форматирования
 * @returns {string} - ИС-форматированная дата
 */
export function formatDateTimeInput(date) {
    return date.toISOString().slice(0, 16);
}

/**
 * Форматирует дату для отображения пользователю (русский формат)
 * @param {Date} date - Дата для форматирования
 * @returns {string} - Отформатированная дата и время
 */
export function formatDateTime(date) {
    return date.toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Валидирует и нормализует Steam URL
 * @param {string} url - URL для валидации
 * @returns {string|null} - Валидный URL или null
 */
export function validateSteamUrl(url) {
    if (!url) return null;
    url = url.trim();
    if (!url) return null;

    // Если не начинается с http, добавляем https://
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
    }

    // Пробуем валидировать как URL
    try {
        new URL(url);
        return url;
    } catch {
        // Если не URL, возвращаем как есть (возможно, пользователь введёт что-то необычное)
        return url;
    }
}

/**
 * Создаёт уникальный UID для события
 * @param {number} [seed] - Сeed для генерации UID
 * @returns {string} - Уникальный UID
 */
export function generateUID(seed = null) {
    const timestamp = seed || Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `${timestamp}-${random}@steamcalendar`;
}

/**
 * Очищает поле ввода от предыдущих значений по умолчанию
 */
export function clearDefaultDateInputs() {
    const startDate = document.getElementById('startDate');
    const endDate = document.getElementById('endDate');

    if (startDate && startDate.value) startDate.value = '';
    if (endDate && endDate.value) endDate.value = '';
}
