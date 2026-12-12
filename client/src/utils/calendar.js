const getDateParts = (eventDate) => {
    const date = String(eventDate).slice(0, 10);
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
        || Number.isNaN(parsedDate.getTime())
        || parsedDate.toISOString().slice(0, 10) !== date
    ) {
        throw new Error('This event has an invalid date and cannot be added to a calendar.');
    }

    return date.split('-').map(Number);
};

const formatDate = ([year, month, day]) => (
    `${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`
);

const formatTime = (time) => `${time.replace(':', '')}00`;

const getEventDateRange = (event) => {
    const dateParts = getDateParts(event.date);
    const hasTimes = event.startTime && event.endTime;
    if (!hasTimes) {
        const nextDay = new Date(Date.UTC(dateParts[0], dateParts[1] - 1, dateParts[2] + 1));
        return {
            allDay: true,
            start: formatDate(dateParts),
            end: formatDate([nextDay.getUTCFullYear(), nextDay.getUTCMonth() + 1, nextDay.getUTCDate()])
        };
    }

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(event.startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(event.endTime)) {
        throw new Error('This event has an invalid time and cannot be added to a calendar.');
    }

    return {
        allDay: false,
        start: `${formatDate(dateParts)}T${formatTime(event.startTime)}`,
        end: `${formatDate(dateParts)}T${formatTime(event.endTime)}`
    };
};

const escapeCalendarText = (value) => String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

export const getGoogleCalendarUrl = (event) => {
    const dates = getEventDateRange(event);
    const url = new URL('https://calendar.google.com/calendar/render');
    url.search = new URLSearchParams({
        action: 'TEMPLATE',
        text: event.title,
        dates: `${dates.start}/${dates.end}`,
        details: event.description || '',
        location: event.location || ''
    }).toString();
    return url.toString();
};

export const downloadEventCalendarFile = (event) => {
    const dates = getEventDateRange(event);
    const dateLine = dates.allDay
        ? `DTSTART;VALUE=DATE:${dates.start}\r\nDTEND;VALUE=DATE:${dates.end}`
        : `DTSTART:${dates.start}\r\nDTEND:${dates.end}`;
    const content = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//EventSphere//Event Calendar//EN',
        'BEGIN:VEVENT',
        `UID:${escapeCalendarText(event._id)}@eventsphere`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
        dateLine,
        `SUMMARY:${escapeCalendarText(event.title)}`,
        `DESCRIPTION:${escapeCalendarText(event.description)}`,
        `LOCATION:${escapeCalendarText(event.location)}`,
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${String(event.title || 'event').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'event'}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
};
