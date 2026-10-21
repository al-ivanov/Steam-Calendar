// ========================================
// EXPORT - Генерация и экспорт ICS файлов
// ========================================

import { escapeICS, formatICSDate, validateSteamUrl } from './utils.js';
import { store } from './store.js';

const ICS_HEADER = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Steam Calendar//EN\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\n';
const ICS_FOOTER = 'END:VCALENDAR\r\n';

/**
 * Собирает VEVENT.
 * DTSTART/DTEND пишутся как UTC через toISOString.
 * Выбранный пояс сохраняется отдельно и время не сдвигает.
 */
export function generateVEVENT(event) {
    let vevent = 'BEGIN:VEVENT\r\n';
    vevent += `UID:${event.id}@steamcalendar\r\n`;
    vevent += `DTSTAMP:${formatICSDate(new Date())}\r\n`;
    vevent += `DTSTART:${formatICSDate(event.start)}\r\n`;
    vevent += `DTEND:${formatICSDate(event.end)}\r\n`;
    vevent += `SUMMARY:${escapeICS(event.name)}\r\n`;

    if (event.description) {
        vevent += `DESCRIPTION:${escapeICS(event.description)}\r\n`;
    }

    if (event.url) {
        const validUrl = validateSteamUrl(event.url);
        if (validUrl) {
            vevent += `URL:${escapeICS(validUrl)}\r\n`;
        }
    }

    if (event.timezone && event.timezone !== 'UTC') {
        vevent += `X-CUSTOM-TIMEZONE:${event.timezone}\r\n`;
    }

    vevent += 'END:VEVENT\r\n';
    return vevent;
}

/**
 * Генерирует полный ICS для всех событий в store.
 */
export function generateICS() {
    let icsContent = ICS_HEADER;
    icsContent += `CREATED:${formatICSDate(new Date())}\r\n`;
    icsContent += `LAST-MODIFIED:${formatICSDate(new Date())}\r\n`;

    store.getEvents().forEach((event) => {
        icsContent += generateVEVENT(event);
    });

    icsContent += ICS_FOOTER;
    return icsContent;
}

/**
 * Скачивает ICS файл
 */
export function downloadICS() {
    if (store.getEventCount() === 0) {
        alert('Добавьте хотя бы одно мероприятие!');
        return;
    }

    const icsContent = generateICS();
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `steam-calendar-${new Date().toISOString().split('T')[0]}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Копирует ICS в буфер обмена
 */
export async function copyToClipboard() {
    if (store.getEventCount() === 0) {
        alert('Добавьте хотя бы одно мероприятие!');
        return;
    }

    const btn = document.getElementById('copyBtn');
    try {
        await navigator.clipboard.writeText(generateICS());
        if (!btn) return;

        const originalText = btn.innerHTML;
        btn.innerHTML = '✓ Скопировано в буфер обмена!';
        setTimeout(() => {
            btn.innerHTML = originalText;
        }, 2000);
    } catch (err) {
        console.error('Ошибка копирования:', err);
        alert('Не удалось скопировать. Используйте кнопку "Скачать".');
    }
}
