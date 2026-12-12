const escapeCsvValue = (value) => {
    const text = String(value ?? '');
    const safeText = /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safeText.replace(/"/g, '""')}"`;
};

const formatDateTime = (value) => {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
};

export const downloadBookingHistory = (bookings, currentUser) => {
    const headers = [
        'Booking ID',
        'Event',
        'Event Date',
        'Start Time',
        'End Time',
        'Location',
        'Category',
        'Customer Name',
        'Customer Email',
        'Booking Date',
        'Booking Status',
        'Payment Status',
        'Amount (INR)'
    ];

    const rows = bookings.map(booking => {
        const event = booking.eventId;
        const customer = booking.userId || currentUser;
        return [
            booking._id,
            event?.title || 'Deleted event',
            event?.date ? String(event.date).slice(0, 10) : '',
            event?.startTime || '',
            event?.endTime || '',
            event?.location || '',
            event?.category || '',
            customer?.name || '',
            customer?.email || '',
            formatDateTime(booking.createdAt),
            booking.status || '',
            String(booking.paymentStatus || '').replace('_', ' '),
            booking.amount ?? ''
        ];
    });

    const csv = `\uFEFF${[headers, ...rows]
        .map(row => row.map(escapeCsvValue).join(','))
        .join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `booking-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
};
