// Store events
let events = [];

// Format date for ICS
function formatICSDate(date) {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

// Generate ICS file
function generateICS() {
    let icsContent = 'BEGIN:VCALENDAR\r\n';
    icsContent += 'VERSION:2.0\r\n';
    icsContent += 'PRODID:-//Steam Calendar//EN\r\n';
    icsContent += 'CALSCALE:GREGORIAN\r\n';
    icsContent += 'METHOD:PUBLISH\r\n';

    events.forEach(event => {
        icsContent += 'BEGIN:VEVENT\r\n';
        icsContent += `UID:${event.id}@steamcalendar\r\n`;
        icsContent += `DTSTAMP:${formatICSDate(new Date())}\r\n`;
        icsContent += `DTSTART:${formatICSDate(event.start)}\r\n`;
        icsContent += `DTEND:${formatICSDate(event.end)}\r\n`;
        icsContent += `SUMMARY:${event.name}\r\n`;
        
        if (event.description) {
            icsContent += `DESCRIPTION:${event.description}\r\n`;
        }
        
        if (event.url) {
            icsContent += `URL:${event.url}\r\n`;
        }
        
        icsContent += 'END:VEVENT\r\n';
    });

    icsContent += 'END:VCALENDAR\r\n';
    return icsContent;
}

// Download ICS file
function downloadICS() {
    if (events.length === 0) {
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

// Render events list
function renderEvents() {
    const container = document.getElementById('eventsContainer');
    const listDiv = document.getElementById('eventsList');
    
    if (events.length === 0) {
        listDiv.classList.add('hidden');
        return;
    }

    listDiv.classList.remove('hidden');
    container.innerHTML = events.map((event, index) => `
        <div class="event-card bg-steam-medium border border-steam-light rounded-lg p-5 flex items-center justify-between">
            <div class="flex-1">
                <div class="font-semibold text-lg text-steam-blue">${escapeHtml(event.name)}</div>
                <div class="text-sm text-gray-400 mt-1">
                    📅 ${formatDateTime(event.start)} — ${formatDateTime(event.end)}
                </div>
                ${event.description ? `<div class="text-sm text-gray-500 mt-1">${escapeHtml(event.description)}</div>` : ''}
                ${event.url ? `<div class="text-sm text-steam-blue mt-1">🔗 <a href="${escapeHtml(event.url)}" target="_blank" class="hover:underline">Steam</a></div>` : ''}
            </div>
            <button onclick="removeEvent(${index})" class="ml-4 text-gray-500 hover:text-red-400 transition-colors">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
            </button>
        </div>
    `).join('');
}

// Format date for display
function formatDateTime(date) {
    return date.toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add event
function addEvent(eventData) {
    events.push({
        id: Date.now(),
        ...eventData
    });
    renderEvents();
}

// Remove event
function removeEvent(index) {
    events.splice(index, 1);
    renderEvents();
}

// Set preset values
function setPreset(type) {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const formatDateForInput = (date) => {
        return date.toISOString().slice(0, 16);
    };

    switch(type) {
        case 'sale':
            document.getElementById('eventName').value = 'Steam Sale';
            document.getElementById('description').value = 'Ежегодная распродажа в Steam';
            document.getElementById('startDate').value = formatDateForInput(now);
            document.getElementById('endDate').value = formatDateForInput(nextWeek);
            break;
        case 'release':
            document.getElementById('eventName').value = 'Релиз новой игры';
            document.getElementById('description').value = 'Дата выхода игры в Steam';
            document.getElementById('startDate').value = formatDateForInput(tomorrow);
            document.getElementById('endDate').value = formatDateForInput(new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000));
            break;
        case 'event':
            document.getElementById('eventName').value = 'Игровое событие';
            document.getElementById('description').value = 'Специальное событие в игре';
            document.getElementById('startDate').value = formatDateForInput(now);
            document.getElementById('endDate').value = formatDateForInput(new Date(now.getTime() + 3 * 60 * 60 * 1000));
            break;
    }
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('eventForm').addEventListener('submit', function(e) {
        e.preventDefault();

        const name = document.getElementById('eventName').value.trim();
        const startDate = new Date(document.getElementById('startDate').value);
        const endDate = new Date(document.getElementById('endDate').value);
        const description = document.getElementById('description').value.trim();
        const steamUrl = document.getElementById('steamUrl').value.trim();
        const timezone = document.getElementById('timezone').value;

        // Validation
        if (startDate >= endDate) {
            alert('Дата окончания должна быть позже даты начала!');
            return;
        }

        addEvent({
            name,
            start: startDate,
            end: endDate,
            description: description || null,
            url: steamUrl || null,
            timezone
        });

        // Reset form
        this.reset();
        document.getElementById('eventName').focus();
    });

    document.getElementById('downloadBtn').addEventListener('click', downloadICS);

    // Set default dates
    const now = new Date();
    const later = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    
    const formatDateForInput = (date) => {
        return date.toISOString().slice(0, 16);
    };
    
    document.getElementById('startDate').value = formatDateForInput(now);
    document.getElementById('endDate').value = formatDateForInput(later);
});
