// ========================================
// SCHEDULE - Импорт таблиц распродаж из руководства Steam
// ========================================

const MONTHS = {
    января: 1,
    февраля: 2,
    марта: 3,
    апреля: 4,
    мая: 5,
    июня: 6,
    июля: 7,
    августа: 8,
    сентября: 9,
    октября: 10,
    ноября: 11,
    декабря: 12
};

const DATE_RANGE = /(\d{1,2})\s+([а-яё]+)\s*[–—-]\s*(\d{1,2})\s+([а-яё]+)/i;
const MOSCOW_OFFSET_HOURS = 3;

/**
 * Приводит ссылку к https://steamcommunity.com/sharedfiles/filedetails/?id=...
 */
export function normalizeGuideUrl(input) {
    const raw = (input || '').trim();
    if (!raw) {
        throw new Error('Вставьте ссылку на руководство Steam.');
    }

    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let parsed;
    try {
        parsed = new URL(withProtocol);
    } catch {
        throw new Error('Не получилось прочитать ссылку.');
    }

    const host = parsed.hostname.replace(/^www\./, '');
    if (host !== 'steamcommunity.com' || !parsed.pathname.includes('/sharedfiles/filedetails')) {
        throw new Error('Нужна ссылка на руководство Steam: steamcommunity.com/sharedfiles/filedetails/');
    }
    if (!parsed.searchParams.get('id')) {
        throw new Error('В ссылке нет id руководства.');
    }

    parsed.protocol = 'https:';
    return parsed.toString();
}

/**
 * «12 октября – 19 октября» или «14 января - 18 января».
 * Возвращает null, если даты ещё не объявлены.
 */
export function parseDateRange(text) {
    const match = String(text || '').replace(/\s+/g, ' ').trim().match(DATE_RANGE);
    if (!match) return null;

    const startMonth = MONTHS[match[2].toLowerCase()];
    const endMonth = MONTHS[match[4].toLowerCase()];
    if (!startMonth || !endMonth) return null;

    return {
        startDay: Number(match[1]),
        startMonth,
        endDay: Number(match[3]),
        endMonth
    };
}

/**
 * 20:00 по Москве. Пояс без перехода на летнее время, UTC+3.
 */
export function moscowDateTime(year, month, day, hour) {
    return new Date(Date.UTC(year, month - 1, day, hour - MOSCOW_OFFSET_HOURS, 0, 0));
}

/**
 * Таблица года начинается с зимней распродажи прошлого декабря.
 * Дальше месяцы идут по порядку, переход через январь увеличивает год.
 */
export function assignEventYears(rows, tableYear) {
    let cursorYear = tableYear;
    let lastMonth = 0;

    return rows.map((row, index) => {
        if (index === 0 && row.startMonth === 12 && row.endMonth < row.startMonth) {
            cursorYear = tableYear;
            lastMonth = row.endMonth;
            return { ...row, startYear: tableYear - 1, endYear: tableYear };
        }

        if (lastMonth && row.startMonth < lastMonth) {
            cursorYear += 1;
        }

        const startYear = cursorYear;
        if (row.endMonth < row.startMonth) {
            const endYear = cursorYear + 1;
            cursorYear = endYear;
            lastMonth = row.endMonth;
            return { ...row, startYear, endYear };
        }

        lastMonth = row.startMonth;
        return { ...row, startYear, endYear: cursorYear };
    });
}

function cleanText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
}

function isPlaceholder(text) {
    return /^[.….\s]+$/.test(text);
}

function hourFromSection(text) {
    const match = text.match(/(\d{1,2}):(\d{2})\s*по\s*МСК/i);
    if (!match) return 20;
    const hour = Number(match[1]);
    return hour >= 0 && hour <= 23 ? hour : 20;
}

/**
 * Читает все таблицы bb_table в разделах руководства.
 * Прошедшие (конец уже наступил) не попадают в upcoming.
 */
export function parseGuideSchedule(html, now = new Date()) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const dated = [];
    const undated = [];

    doc.querySelectorAll('.subSection').forEach((section) => {
        const tables = section.querySelectorAll('.bb_table');
        if (!tables.length) return;

        const title = cleanText(section.querySelector('.subSectionTitle')?.textContent);
        const yearMatch = title.match(/20\d{2}/);
        if (!yearMatch) return;

        const tableYear = Number(yearMatch[0]);
        const hour = hourFromSection(section.textContent);
        const rows = [];

        tables.forEach((table) => {
            table.querySelectorAll('.bb_table_tr').forEach((tr) => {
                const cells = [...tr.querySelectorAll('.bb_table_td')].map((cell) => cleanText(cell.textContent));
                if (cells.length < 2 || !cells[0] || isPlaceholder(cells[0])) return;

                const range = parseDateRange(cells[1]);
                if (!range) {
                    undated.push(cells[0]);
                    return;
                }
                rows.push({ name: cells[0], hour, ...range });
            });
        });

        dated.push(...assignEventYears(rows, tableYear));
    });

    const upcoming = [];
    const seen = new Set();
    let skippedPast = 0;

    dated.forEach((event) => {
        const start = moscowDateTime(event.startYear, event.startMonth, event.startDay, event.hour);
        const end = moscowDateTime(event.endYear, event.endMonth, event.endDay, event.hour);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= now) {
            skippedPast += 1;
            return;
        }

        const key = `${event.name}|${start.toISOString()}|${end.toISOString()}`;
        if (seen.has(key)) return;
        seen.add(key);

        upcoming.push({
            name: event.name,
            start,
            end,
            hour: event.hour
        });
    });

    upcoming.sort((a, b) => a.start - b.start);

    return { upcoming, skippedPast, undated };
}

async function fetchGuideHtml(guideUrl) {
    const response = await fetch(`https://r.jina.ai/${guideUrl}`, {
        headers: { 'X-Return-Format': 'html' }
    });
    if (!response.ok) {
        throw new Error('Не удалось открыть страницу руководства.');
    }

    const html = await response.text();
    if (!html.includes('bb_table')) {
        throw new Error('На странице не нашлось таблиц с датами.');
    }
    return html;
}

/**
 * Загружает руководство и возвращает предстоящие мероприятия.
 */
export async function importGuideSchedule(rawUrl, now = new Date()) {
    const url = normalizeGuideUrl(rawUrl);
    const html = await fetchGuideHtml(url);
    const parsed = parseGuideSchedule(html, now);

    const events = parsed.upcoming.map((event) => ({
        name: event.name,
        start: event.start,
        end: event.end,
        description: `Начало и конец в ${String(event.hour).padStart(2, '0')}:00 МСК`,
        url,
        timezone: 'Europe/Moscow'
    }));

    return {
        url,
        events,
        skippedPast: parsed.skippedPast,
        undated: parsed.undated
    };
}
