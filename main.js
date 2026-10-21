/**
 * ========================================
 * MAIN - Точка входа приложения Steam Calendar
 * ========================================
 */

import { initUIComponents } from './components.js';

document.addEventListener('DOMContentLoaded', async () => {
    if ('serviceWorker' in navigator) {
        try {
            const registration = await navigator.serviceWorker.register('service-worker.js');
            console.log('Service Worker зарегистрирован:', registration.scope);
        } catch (error) {
            console.warn('Регистрация Service Worker не удалась:', error);
        }
    }

    initUIComponents();
});
