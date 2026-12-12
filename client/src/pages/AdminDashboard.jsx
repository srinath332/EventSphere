import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api, { getEventImageUrl } from '../utils/axios';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaChartLine, FaClock, FaDownload, FaMapMarkerAlt, FaPlus, FaTicketAlt, FaTrashAlt, FaUsers } from 'react-icons/fa';
import { downloadBookingHistory } from '../utils/bookingExport';

const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const hour = hours % 12 || 12;
    return `${hour}:${String(minutes).padStart(2, '0')} ${period}`;
};

const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const AdminDashboard = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [events, setEvents] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionNotice, setActionNotice] = useState('');

    const [showEventForm, setShowEventForm] = useState(false);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [creatingEvent, setCreatingEvent] = useState(false);
    const [formData, setFormData] = useState({
        title: '', description: '', date: '', startTime: '', endTime: '', location: '', category: '', totalSeats: '', ticketPrice: '', image: '', status: 'published'
    });

    useEffect(() => {
        if (imageFile) {
            const previewUrl = URL.createObjectURL(imageFile);
            setImagePreview(previewUrl);
            return () => URL.revokeObjectURL(previewUrl);
        }
        setImagePreview(formData.image);
    }, [imageFile, formData.image]);

    useEffect(() => {
        if (!user || user.role !== 'admin') {
            navigate('/login');
            return;
        }
        fetchData();
    }, [user, navigate]);

    const fetchData = async () => {
        try {
            const [eventsRes, bookingsRes] = await Promise.all([
                api.get('/events'),
                api.get('/bookings/my') // Admin gets all bookings
            ]);
            try {
                const analyticsRes = await api.get('/events/analytics/summary');
                setAnalytics(analyticsRes.data);
            } catch (error) {
                console.error('Error fetching analytics', error);
            }
            setEvents(eventsRes.data);
            setBookings(bookingsRes.data);
        } catch (error) {
            console.error('Error fetching admin data', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateEvent = async (e) => {
        e.preventDefault();
        if (formData.date < getTodayDate()) {
            return;
        }
        if (formData.endTime <= formData.startTime) {
            alert('End time must be after start time');
            return;
        }
        setCreatingEvent(true);
        try {
            const eventData = new FormData();
            Object.entries(formData).forEach(([key, value]) => {
                if (key !== 'image') eventData.append(key, value);
            });
            if (formData.image) eventData.append('imageUrl', formData.image);
            if (imageFile) eventData.append('image', imageFile);
            await api.post('/events', eventData);
            setShowEventForm(false);
            setFormData({ title: '', description: '', date: '', startTime: '', endTime: '', location: '', category: '', totalSeats: '', ticketPrice: '', image: '', status: 'published' });
            setImageFile(null);
            fetchData();
        } catch (error) {
            alert(error.response?.data?.message || 'Error creating event');
        } finally {
            setCreatingEvent(false);
        }
    };

    const handleDeleteEvent = async (id) => {
        if (window.confirm('Are you sure you want to delete this event?')) {
            try {
                await api.delete(`/events/${id}`);
                fetchData();
            } catch (error) {
                alert('Error deleting event');
            }
        }
    };

    const handleConfirmBooking = async (id, paymentStatus) => {
        try {
            const { data } = await api.put(`/bookings/${id}/confirm`, { paymentStatus });
            setBookings(currentBookings => currentBookings.map(booking => (
                booking._id === id
                    ? { ...booking, status: 'confirmed', paymentStatus }
                    : booking
            )));
            setActionNotice(data.emailWarning || '');
            await fetchData();
        } catch (error) {
            alert(error.response?.data?.error || error.response?.data?.message || 'Error confirming booking');
        }
    };

    const handleCancelBooking = async (id) => {
        if (window.confirm('Cancel this user\'s booking request?')) {
            try {
                await api.delete(`/bookings/${id}`);
                fetchData();
            } catch (error) {
                alert(error.response?.data?.message || 'Error cancelling booking');
            }
        }
    };

    const handleStatusChange = async (eventId, status) => {
        try {
            await api.put(`/events/${eventId}`, { status });
            fetchData();
        } catch (error) {
            alert(error.response?.data?.message || 'Error updating event status');
        }
    };

    const maxEventRevenue = Math.max(1, ...(analytics?.eventRevenue.map(row => Number(row.value)) || []));

    if (loading) return <div className="surface-card h-[620px] animate-pulse" />;

    return (
        <div className="mx-auto w-full max-w-[1480px]">
            <div className="relative mb-8 flex flex-col justify-between gap-8 overflow-hidden rounded-[2rem] bg-[radial-gradient(ellipse_at_82%_20%,rgba(215,244,91,0.15),transparent_35%),linear-gradient(115deg,#171a14_0%,#24291e_100%)] p-6 text-white shadow-[0_30px_75px_rgba(24,30,18,0.16)] sm:rounded-[2.25rem] sm:p-9 md:flex-row md:items-end">
                <div className="pointer-events-none absolute -right-12 -top-32 h-80 w-80 rounded-full border border-white/[0.08]" aria-hidden="true" />
                <div className="pointer-events-none absolute -right-2 -top-24 hidden h-64 w-64 rounded-full border border-[#d7f45b]/20 md:block" aria-hidden="true" />
                <div className="relative">
                    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#d7f45b]/20 bg-white/[0.06] px-3 py-1.5 text-[0.62rem] font-black uppercase tracking-[0.2em] text-[#d7f45b]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#d7f45b] shadow-[0_0_10px_rgba(215,244,91,0.8)]" />
                        EventSphere · Admin workspace
                    </p>
                    <h1 className="mb-2 text-3xl font-black tracking-[-0.055em] sm:text-5xl">Your events, in motion.</h1>
                    <p className="max-w-xl text-sm leading-6 text-white/60 sm:text-base">Create standout experiences, track bookings, and keep every event running smoothly.</p>
                </div>
                <button
                    onClick={() => setShowEventForm(!showEventForm)}
                    className="relative inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#d7f45b] px-6 py-4 text-sm font-black text-neutral-950 shadow-[0_10px_28px_rgba(215,244,91,0.18)] transition hover:-translate-y-0.5 hover:bg-[#e1ff76] md:w-auto"
                >
                    <FaPlus size={12} />
                    {showEventForm ? 'Close event form' : 'Create an event'}
                </button>
            </div>

            {actionNotice && (
                <div role="status" className="mb-6 rounded-2xl border border-amber-200/80 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-800 shadow-sm">
                    {actionNotice}
                </div>
            )}

            <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="group surface-card flex items-center justify-between p-5 transition hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(31,39,22,0.1)] sm:p-6">
                    <div>
                        <p className="mb-2 text-[0.62rem] font-black uppercase tracking-[0.18em] text-neutral-400">Total revenue</p>
                        <h3 className="text-3xl font-black tracking-[-0.055em] text-neutral-950">₹{bookings.reduce((sum, b) => b.paymentStatus === 'paid' && b.status === 'confirmed' ? sum + b.amount : sum, 0).toLocaleString('en-IN')}</h3>
                        <p className="mt-1 text-xs font-medium text-neutral-400">Confirmed paid bookings</p>
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#edf4d8] text-xl text-[#617f28] transition group-hover:bg-[#d7f45b]"><FaChartLine /></div>
                </div>
                <div className="group surface-card flex items-center justify-between p-5 transition hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(31,39,22,0.1)] sm:p-6">
                    <div>
                        <p className="mb-2 text-[0.62rem] font-black uppercase tracking-[0.18em] text-neutral-400">Paid clients</p>
                        <h3 className="text-3xl font-black tracking-[-0.055em] text-neutral-950">{new Set(bookings.filter(b => b.paymentStatus === 'paid' && b.status === 'confirmed').map(b => b.userId?._id)).size}</h3>
                        <p className="mt-1 text-xs font-medium text-neutral-400">Attendees with confirmed payment</p>
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#edf0e9] text-xl text-neutral-700 transition group-hover:bg-[#dfe8cc]"><FaUsers /></div>
                </div>
                <div className="group surface-card flex items-center justify-between p-5 transition hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(31,39,22,0.1)] sm:p-6">
                    <div>
                        <p className="mb-2 text-[0.62rem] font-black uppercase tracking-[0.18em] text-neutral-400">Pending requests</p>
                        <h3 className="text-3xl font-black tracking-[-0.055em] text-neutral-950">{bookings.filter(b => b.status === 'pending').length}</h3>
                        <p className="mt-1 text-xs font-medium text-neutral-400">Waiting for your review</p>
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#fff4d8] text-xl text-[#987223] transition group-hover:bg-[#ffe6a9]"><FaClock /></div>
                </div>
            </div>

            {analytics && (
                <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="surface-card p-5 sm:p-6">
                        <p className="mb-4 text-[0.63rem] font-black uppercase tracking-[0.19em] text-[#7b8960]">Booking overview</p>
                        <div className="space-y-3">
                            {[
                                ['All bookings', analytics.totals.bookings, 'bg-[#8da64b]'],
                                ['Confirmed', analytics.totals.confirmed, 'bg-emerald-500'],
                                ['Pending', analytics.totals.pending, 'bg-amber-400'],
                                ['Cancelled', analytics.totals.cancelled, 'bg-red-400'],
                                ['Reviews', analytics.totals.reviews, 'bg-sky-500'],
                            ].map(([label, value, color]) => (
                                <div key={label} className="flex items-center gap-3 text-sm">
                                    <span className={`h-2 w-2 rounded-full ${color}`} />
                                    <span className="flex-1 text-neutral-500">{label}</span>
                                    <strong className="text-neutral-900">{value}</strong>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="surface-card p-5 sm:p-6 lg:col-span-2">
                        <p className="mb-4 text-[0.63rem] font-black uppercase tracking-[0.19em] text-[#7b8960]">Revenue by event</p>
                        {analytics.eventRevenue.length ? (
                            <div className="space-y-4">
                                {analytics.eventRevenue.map(row => {
                                    const percentage = Math.max((Number(row.value) / maxEventRevenue) * 100, 4);
                                    return (
                                        <div key={row.name}>
                                            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                                                <span className="truncate font-semibold text-neutral-700">{row.name}</span>
                                                <strong className="shrink-0 text-neutral-950">₹{Number(row.value).toLocaleString('en-IN')}</strong>
                                            </div>
                                            <div className="h-2 overflow-hidden rounded-full bg-[#edf0e7]">
                                                <div className="h-full rounded-full bg-gradient-to-r from-[#9ab449] to-[#d7f45b]" style={{ width: `${percentage}%` }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : <p className="rounded-xl bg-[#f8f9f4] px-4 py-6 text-center text-sm text-neutral-400">No paid revenue yet</p>}
                    </div>
                </div>
            )}

            {showEventForm && (
                <div className="surface-card mb-8 p-5 sm:p-8">
                <p className="mb-2 text-[0.63rem] font-black uppercase tracking-[0.19em] text-[#7b8960]">New experience</p>
                <h2 className="mb-6 text-2xl font-black tracking-[-0.04em] text-gray-900">Create new event</h2>
                    <form onSubmit={handleCreateEvent} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <input required type="text" placeholder="Event title" className="field" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                        <input required type="text" placeholder="Category (e.g., Tech, Music)" className="field" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} />
                        <div>
                            <input required type="date" min={getTodayDate()} className="field" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                            {formData.date && formData.date < getTodayDate() && (
                                <p className="mt-1 text-sm text-red-600" role="alert">Event date cannot be in the past.</p>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <label className="text-sm font-semibold text-gray-700">
                                Start Time
                                <input required type="time" className="field mt-2" value={formData.startTime} onChange={e => setFormData({ ...formData, startTime: e.target.value })} />
                            </label>
                            <label className="text-sm font-semibold text-gray-700">
                                End Time
                                <input required type="time" min={formData.startTime || undefined} className="field mt-2" value={formData.endTime} onChange={e => setFormData({ ...formData, endTime: e.target.value })} />
                            </label>
                        </div>
                        <input required type="text" placeholder="Location" className="field" value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} />
                        <input required type="number" placeholder="Total seats" className="field" value={formData.totalSeats} onChange={e => setFormData({ ...formData, totalSeats: e.target.value })} />
                        <input required type="number" placeholder="Ticket price (0 for free)" className="field" value={formData.ticketPrice} onChange={e => setFormData({ ...formData, ticketPrice: e.target.value })} />
                        <select className="field" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                            <option value="draft">Draft</option>
                            <option value="published">Published</option>
                            <option value="completed">Completed</option>
                        </select>

                        <div className="md:col-span-2 space-y-4">
                            <label className="block">
                                <span className="block text-sm font-semibold text-gray-700 mb-2">Upload poster image (JPG, PNG, GIF or WEBP; max 5 MB)</span>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/gif,image/webp"
                                    className="field"
                                    onChange={e => {
                                        const file = e.target.files?.[0] || null;
                                        setImageFile(file);
                                        if (file) setFormData({ ...formData, image: '' });
                                    }}
                                />
                            </label>
                            <div>
                                <label htmlFor="event-image-url" className="block text-sm font-semibold text-gray-700 mb-2">Or provide an image URL</label>
                                <input
                                    id="event-image-url"
                                    type="url"
                                    placeholder="https://example.com/poster.jpg"
                                    className="field"
                                    value={formData.image}
                                    onChange={e => {
                                        setImageFile(null);
                                        setFormData({ ...formData, image: e.target.value });
                                    }}
                                />
                            </div>
                            {imagePreview && (
                                <img src={imagePreview} alt="Event poster preview" className="max-h-56 rounded-2xl border border-black/10 bg-[#f7f8f3] object-contain p-2" />
                            )}
                        </div>

                        <textarea required placeholder="Describe the event..." className="field h-32 md:col-span-2" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                        <button type="submit" disabled={creatingEvent} className="primary-button md:col-span-2">{creatingEvent ? 'Publishing...' : 'Publish event'}</button>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                {/* Events Section */}
                <div className="flex flex-col">
                    <div className="mb-4 flex items-end justify-between gap-3 px-1">
                        <div>
                            <p className="mb-1 text-[0.63rem] font-black uppercase tracking-[0.19em] text-[#7b8960]">Your event portfolio</p>
                            <h2 className="text-2xl font-black tracking-[-0.045em] text-gray-900">All events</h2>
                        </div>
                        <span className="rounded-full border border-[#dce8bd] bg-[#f3f7e9] px-3.5 py-1.5 text-xs font-black text-[#587522]">{events.length} total</span>
                    </div>
                    <div className="overflow-hidden rounded-[1.65rem] border border-black/[0.055] bg-white shadow-[0_18px_55px_rgba(31,39,22,0.06)]">
                        <ul className="max-h-[720px] space-y-3 overflow-y-auto bg-[#f7f8f3] p-3 sm:p-4">
                            {events.length === 0 ? <li className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500">No events created yet.</li> :
                                events.map(event => (
                                    <li key={event._id} className="group flex flex-col gap-3 rounded-2xl border border-black/[0.055] bg-white p-3.5 shadow-[0_4px_14px_rgba(25,31,18,0.025)] transition hover:-translate-y-0.5 hover:border-[#d9e3c3] hover:shadow-[0_12px_28px_rgba(25,31,18,0.07)] sm:flex-row sm:items-center sm:p-4">
                                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                            <div className="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-xl bg-[#edf0e7]">
                                                {event.image ? (
                                                    <img src={getEventImageUrl(event.image)} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center bg-[#20251a] text-[#d7f45b]"><FaTicketAlt /></div>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="mb-1 flex flex-wrap items-center gap-2">
                                                    <h4 className="truncate font-black leading-tight tracking-tight text-gray-900">{event.title}</h4>
                                                    <span className="rounded-full bg-[#f1f3eb] px-2 py-0.5 text-[0.58rem] font-black uppercase tracking-wider text-[#73834f]">{event.category || 'Event'}</span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.7rem] font-medium text-gray-500">
                                                    <span className="inline-flex items-center gap-1.5"><FaCalendarAlt className="text-[#8da64b]" />{new Date(event.date).toLocaleDateString()}</span>
                                                    {event.startTime && event.endTime && <span>{formatTime(event.startTime)} - {formatTime(event.endTime)}</span>}
                                                    <span className="inline-flex items-center gap-1.5"><FaMapMarkerAlt className="text-neutral-400" />{event.location}</span>
                                                    <span className="inline-flex items-center gap-1.5"><FaUsers className="text-neutral-400" />{Math.max(0, event.totalSeats - event.availableSeats)} booked · {event.availableSeats} left</span>
                                                </div>
                                                <select
                                                    value={event.status || 'published'}
                                                    onChange={e => handleStatusChange(event._id, e.target.value)}
                                                    className="mt-2.5 rounded-full border border-black/[0.08] bg-[#fbfcf9] px-3 py-1.5 text-xs font-bold text-neutral-700 outline-none transition focus:border-[#9dbb53] focus:ring-4 focus:ring-[#d7f45b]/20"
                                                    aria-label={`Status for ${event.title}`}
                                                >
                                                    <option value="draft">Draft</option>
                                                    <option value="published">Published</option>
                                                    <option value="completed">Completed</option>
                                                </select>
                                            </div>
                                        </div>
                                        <button onClick={() => handleDeleteEvent(event._id)} aria-label={`Delete ${event.title}`} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-red-100 bg-red-50/70 px-4 py-2 text-xs font-bold text-red-500 transition hover:border-red-500 hover:bg-red-500 hover:text-white sm:self-center">
                                            <FaTrashAlt size={11} /> Delete
                                        </button>
                                    </li>
                                ))
                            }
                        </ul>
                    </div>
                </div>

                {/* Bookings Section */}
                <div className="flex flex-col">
                    <div className="mb-4 flex items-end justify-between gap-3 px-1">
                        <div>
                            <p className="mb-1 text-[0.63rem] font-black uppercase tracking-[0.19em] text-[#7b8960]">Attendee activity</p>
                            <h2 className="text-2xl font-black tracking-[-0.045em] text-gray-900">Bookings</h2>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => downloadBookingHistory(bookings, user)}
                                disabled={!bookings.length}
                                className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <FaDownload /> Download CSV
                            </button>
                            <span className="rounded-full bg-[#fff4d8] px-3 py-1.5 text-xs font-black text-[#987223]">{bookings.length}</span>
                        </div>
                    </div>
                    <div className="overflow-hidden rounded-[1.65rem] border border-black/[0.055] bg-white shadow-[0_18px_55px_rgba(31,39,22,0.06)]">
                        <ul className="max-h-[720px] space-y-3 overflow-y-auto bg-[#f7f8f3] p-3 sm:p-4">
                            {bookings.length === 0 ? <li className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500">No bookings yet.</li> :
                                bookings.map(booking => (
                                    <li key={booking._id} className="rounded-2xl border border-black/[0.055] bg-white p-4 shadow-[0_4px_14px_rgba(25,31,18,0.025)] transition hover:border-[#d9e3c3] hover:shadow-[0_12px_28px_rgba(25,31,18,0.07)] sm:p-5">
                                        <div className="mb-4 flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-sm font-black ${booking.status === 'pending' ? 'bg-amber-50 text-amber-700' : booking.status === 'confirmed' ? 'bg-[#edf5d9] text-[#55731e]' : 'bg-red-50 text-red-600'}`}>
                                                    {(booking.userId?.name || 'A').charAt(0).toUpperCase()}
                                                </span>
                                                <div className="min-w-0">
                                                    <h4 className="truncate font-black leading-tight tracking-tight text-gray-900">{booking.eventId?.title || 'Deleted Event'}</h4>
                                                    <p className="mt-1 truncate text-xs text-neutral-400">{booking.userId?.name || 'Attendee'} · {booking.userId?.email || 'No email available'}</p>
                                                </div>
                                            </div>
                                            <div className="flex shrink-0 flex-col items-end gap-1">
                                                <span className={`rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.13em] ${booking.status === 'confirmed' ? 'bg-[#edf5d9] text-[#55731e]' : booking.status === 'cancelled' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{booking.status}</span>
                                                {booking.status !== 'cancelled' && <span className={`rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.13em] ${booking.paymentStatus === 'paid' ? 'bg-blue-50 text-blue-700' : 'bg-neutral-100 text-neutral-600'}`}>{booking.paymentStatus.replace('_', ' ')}</span>}
                                            </div>
                                        </div>
                                        <div className="mb-3 grid gap-2 rounded-xl border border-black/[0.04] bg-[#f8f9f4] p-3 text-sm sm:grid-cols-2">
                                            <div>
                                                <p className="text-[0.58rem] font-black uppercase tracking-[0.14em] text-gray-400">Ticket amount</p>
                                                <p className={`mt-1 font-bold ${booking.amount === 0 ? 'text-green-600' : 'text-neutral-800'}`}>{booking.amount === 0 ? 'Free' : `₹${booking.amount}`}</p>
                                            </div>
                                            <div>
                                                <p className="text-[0.58rem] font-black uppercase tracking-[0.14em] text-gray-400">Requested</p>
                                                <p className="mt-1 font-semibold text-neutral-700">{new Date(booking.createdAt).toLocaleString()}</p>
                                            </div>
                                            {booking.eventId && (
                                                <div className="sm:col-span-2">
                                                    <p className="text-[0.58rem] font-black uppercase tracking-[0.14em] text-gray-400">Seats left</p>
                                                    <p className={`mt-1 font-bold ${booking.eventId.availableSeats > 0 ? 'text-green-600' : 'text-red-500'}`}>{booking.eventId.availableSeats} <span className="font-medium text-neutral-400">of {booking.eventId.totalSeats}</span></p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Action buttons for admin */}
                                        {booking.status === 'pending' && (
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                <button onClick={() => handleConfirmBooking(booking._id, 'paid')} className="min-w-[120px] flex-1 rounded-xl border border-[#dce8bd] bg-[#f3f7e9] px-3 py-2.5 text-xs font-bold text-[#55731e] transition hover:bg-[#d7f45b] hover:text-neutral-950">
                                                    ✓ Approve as Paid
                                                </button>
                                                <button onClick={() => handleConfirmBooking(booking._id, 'not_paid')} className="min-w-[120px] flex-1 rounded-xl border border-black/[0.08] bg-white px-3 py-2.5 text-xs font-bold text-neutral-700 transition hover:bg-neutral-900 hover:text-white">
                                                    ✓ Approve Undecided
                                                </button>
                                                <button onClick={() => handleCancelBooking(booking._id)} className="w-[80px] rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-500 hover:text-white">
                                                    ✕ Reject
                                                </button>
                                            </div>
                                        )}
                                    </li>
                                ))
                            }
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;