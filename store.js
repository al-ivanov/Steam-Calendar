// ========================================
// STORE - Управление состоянием приложения
// ========================================

const STORAGE_KEY = 'steamCalendarEvents';

export class Store {
    /**
     * Конструктор магазина событий
     */
    constructor() {
        this.events = [];
        this.listeners = new Set();
        this._init();
    }

    /**
     * Подписывает UI на изменения списка.
     * Слушатель вызывается сразу и после каждой записи.
     */
    subscribe(listener) {
        this.listeners.add(listener);
        listener(this.events);
        return () => this.listeners.delete(listener);
    }

    _notify() {
        this.listeners.forEach((listener) => listener(this.events));
    }

    /**
     * Инициализация магазина при загрузке страницы
     */
    _init() {
        this.loadFromStorage();
    }

    /**
     * Загружает события из localStorage
     */
    loadFromStorage() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                this.events = JSON.parse(stored).map(e => ({
                    ...e,
                    start: new Date(e.start),
                    end: new Date(e.end)
                }));
            }
        } catch (error) {
            console.error('Ошибка загрузки событий из localStorage:', error);
            this.events = [];
        }
        this._notify();
    }

    /**
     * Сохраняет события в localStorage
     */
    saveToStorage() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(
                this.events.map(e => ({
                    ...e,
                    start: e.start.toISOString(),
                    end: e.end.toISOString()
                }))
            ));
        } catch (error) {
            console.error('Ошибка сохранения в localStorage:', error);
        }
    }

    /**
     * Получает массив событий
     * @returns {Array} - Массив событий
     */
    getEvents() {
        return this.events;
    }

    /**
     * Добавляет новое событие
     * @param {Object} event - Данные события
     * @param {string} event.name - Название мероприятия
     * @param {Date} event.start - Дата начала
     * @param {Date} event.end - Дата окончания
     * @param {string} [event.description] - Описание
     * @param {string} [event.url] - Ссылка Steam
     * @param {string} event.timezone - Часовой пояс
     * @returns {Object} - Добавленное событие
     */
    addEvent(event) {
        const newEvent = {
            id: Date.now(),
            ...event,
            description: event.description || null,
            url: event.url || null
        };

        this.events.push(newEvent);
        this.saveToStorage();
        this._notify();

        return newEvent;
    }

    /**
     * Заменяет весь список, например после импорта расписания.
     */
    replaceEvents(events) {
        const base = Date.now();
        this.events = events.map((event, index) => ({
            id: base + index,
            name: event.name,
            start: event.start,
            end: event.end,
            description: event.description || null,
            url: event.url || null,
            timezone: event.timezone || 'Europe/Moscow'
        }));
        this.saveToStorage();
        this._notify();
    }

    /**
     * Удаляет событие по индексу
     * @param {number} index - Индекс события в массиве
     */
    removeEvent(index) {
        this.events.splice(index, 1);
        this.saveToStorage();
        this._notify();
    }

    /**
     * Очищает все события
     */
    clearEvents() {
        this.events = [];
        this.saveToStorage();
        this._notify();
    }

    /**
     * Возвращает количество событий
     * @returns {number} - Количество событий
     */
    getEventCount() {
        return this.events.length;
    }
}

export const store = new Store();
