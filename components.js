// ========================================
// COMPONENTS - UI компоненты
// ========================================

import { store } from './store.js';
import { escapeHtml, formatDateTime, formatDateTimeInput } from './utils.js';
import { downloadICS, copyToClipboard } from './export.js';
import { importGuideSchedule } from './schedule.js';

/**
 * Кнопки быстрого добавления событий (Presets)
 */
export class EventPresetComponent {
    constructor() {
        this.presetData = {
            sale: {
                name: 'Steam Summer Sale',
                description: 'Ежегодная летняя распродажа со скидками до 90%',
                defaultDurationDays: 7
            },
            winter_sale: {
                name: 'Steam Winter Sale',
                description: 'Зимняя праздничная распродажа на Steam',
                defaultDurationDays: 14
            },
            autumn_sale: {
                name: 'Steam Autumn Sale',
                description: 'Осенняя распродажа с новыми промо и скидками',
                defaultDurationDays: 14
            },
            release: {
                name: 'Релиз новой игры',
                description: 'Дата официального выхода игры в Steam',
                startOffsetDays: 1,
                defaultDurationHours: 2
            },
            event: {
                name: 'Игровое событие',
                description: 'Специальное сезонное событие в игре с награды и челленджами',
                defaultDurationHours: 3
            },
            free_game: {
                name: 'Бесплатная игра на Steam',
                description: 'Период бесплатного получения игры (обычно в четверг)',
                defaultDurationDays: 7
            }
        };
    }

    init() {
        document.querySelectorAll('[data-preset]').forEach((button) => {
            button.addEventListener('click', () => {
                this.applyPreset(button.dataset.preset);
            });
        });
    }

    applyPreset(type) {
        const preset = this.presetData[type];
        if (!preset) return;

        const startDate = new Date();
        if (preset.startOffsetDays) {
            startDate.setDate(startDate.getDate() + preset.startOffsetDays);
        }

        const endDate = new Date(startDate);
        if (preset.defaultDurationHours) {
            endDate.setTime(startDate.getTime() + preset.defaultDurationHours * 60 * 60 * 1000);
        } else {
            endDate.setTime(startDate.getTime() + preset.defaultDurationDays * 24 * 60 * 60 * 1000);
        }

        document.getElementById('eventName').value = preset.name;
        document.getElementById('description').value = preset.description;
        document.getElementById('startDate').value = formatDateTimeInput(startDate);
        document.getElementById('endDate').value = formatDateTimeInput(endDate);
    }
}

/**
 * Форма добавления мероприятия
 */
export class EventFormComponent {
    init() {
        this.eventNameInput = document.getElementById('eventName');
        this.startDateInput = document.getElementById('startDate');
        this.endDateInput = document.getElementById('endDate');
        this.descriptionInput = document.getElementById('description');
        this.steamUrlInput = document.getElementById('steamUrl');
        this.timezoneSelect = document.getElementById('timezone');

        const form = document.getElementById('eventForm');
        if (!form || !this.eventNameInput) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.submit();
        });

        this.setDefaultValues();
    }

    submit() {
        const name = this.eventNameInput.value.trim();
        if (!name) {
            alert('Укажите название мероприятия!');
            this.eventNameInput.focus();
            return;
        }

        const startDate = new Date(this.startDateInput.value);
        const endDate = new Date(this.endDateInput.value);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            alert('Пожалуйста, выберите корректные даты!');
            return;
        }

        if (startDate >= endDate) {
            alert('Дата окончания должна быть позже даты начала!');
            this.endDateInput.focus();
            return;
        }

        store.addEvent({
            name,
            start: startDate,
            end: endDate,
            description: this.descriptionInput.value.trim() || null,
            url: this.steamUrlInput.value.trim() || null,
            timezone: this.timezoneSelect?.value || 'Europe/Moscow'
        });

        this.resetForm();
    }

    setDefaultValues() {
        if (!this.startDateInput || !this.endDateInput) return;

        const now = new Date();
        const later = new Date(now.getTime() + 2 * 60 * 60 * 1000);
        this.startDateInput.value = formatDateTimeInput(now);
        this.endDateInput.value = formatDateTimeInput(later);
    }

    resetForm() {
        document.getElementById('eventForm').reset();
        this.setDefaultValues();
        this.eventNameInput.focus();
    }
}

/**
 * Список событий
 */
export class EventsListComponent {
    init() {
        this.container = document.getElementById('eventsContainer');
        this.listDiv = document.getElementById('eventsList');
        if (!this.container || !this.listDiv) return;

        this.container.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-remove-index]');
            if (!btn) return;
            store.removeEvent(Number(btn.dataset.removeIndex));
        });

        store.subscribe(() => this.render());
    }

    render() {
        const events = store.getEvents();

        if (events.length === 0) {
            this.listDiv.classList.add('hidden');
            this.container.innerHTML = '';
            return;
        }

        this.listDiv.classList.remove('hidden');
        this.container.innerHTML = events.map((event, index) => `
            <div class="event-card bg-steam-medium border border-steam-light rounded-lg p-5 flex items-center justify-between group">
                <div class="flex-1">
                    <div class="font-semibold text-lg text-steam-blue">${escapeHtml(event.name)}</div>
                    <div class="text-sm text-gray-400 mt-1">
                        📅 ${formatDateTime(event.start)} — ${formatDateTime(event.end)}
                    </div>
                    ${event.description ? `<div class="text-sm text-gray-500 mt-1">${escapeHtml(event.description)}</div>` : ''}
                    ${event.url ? `<div class="text-sm text-steam-blue mt-1">🔗 <a href="${escapeHtml(event.url)}" target="_blank" class="hover:underline">Steam</a></div>` : ''}
                </div>
                <button type="button" data-remove-index="${index}" class="ml-4 text-gray-500 hover:text-red-400 transition-colors group-remove">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        `).join('');
    }
}

/**
 * Кнопки экспорта
 */
export class ExportButtonsComponent {
    init() {
        this.downloadBtn = document.getElementById('downloadBtn');
        this.copyBtn = document.getElementById('copyBtn');

        this.downloadBtn?.addEventListener('click', () => downloadICS());
        this.copyBtn?.addEventListener('click', () => copyToClipboard());
    }
}

/**
 * Загрузка таблиц из руководства Steam
 */
export class GuideImportComponent {
    init() {
        this.form = document.getElementById('importForm');
        this.input = document.getElementById('guideUrl');
        this.button = document.getElementById('importBtn');
        this.status = document.getElementById('importStatus');
        if (!this.form || !this.input) return;

        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.importGuide();
        });
    }

    setStatus(text, isError) {
        if (!this.status) return;
        this.status.textContent = text;
        this.status.classList.toggle('text-red-400', isError);
        this.status.classList.toggle('text-gray-400', !isError);
    }

    async importGuide() {
        const label = this.button.textContent;
        this.button.disabled = true;
        this.button.textContent = 'Загружаю…';
        this.setStatus('Открываю страницу и читаю таблицы…', false);

        try {
            const result = await importGuideSchedule(this.input.value);
            if (result.events.length === 0) {
                this.setStatus('Предстоящих мероприятий с датами не нашлось.', true);
                return;
            }

            store.replaceEvents(result.events);
            const skipped = result.skippedPast
                ? ` Прошедшие не включены: ${result.skippedPast}.`
                : '';
            const undated = result.undated.length
                ? ` Без даты: ${result.undated.join(', ')}.`
                : '';
            this.setStatus(`В календаре ${result.events.length} мероприятий.${skipped}${undated}`, false);
        } catch (error) {
            this.setStatus(error.message || 'Не удалось загрузить расписание.', true);
        } finally {
            this.button.disabled = false;
            this.button.textContent = label;
        }
    }
}

/**
 * Инициализирует все компоненты UI.
 * Вызывать после DOMContentLoaded.
 */
export function initUIComponents() {
    const list = new EventsListComponent();
    const form = new EventFormComponent();
    const preset = new EventPresetComponent();
    const exportButtons = new ExportButtonsComponent();
    const guideImport = new GuideImportComponent();

    list.init();
    form.init();
    preset.init();
    exportButtons.init();
    guideImport.init();

    return {
        form,
        list,
        export: exportButtons,
        preset,
        guideImport
    };
}
