import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../utils/axios';
import { Link, useNavigate } from 'react-router-dom';
import { FaDownload, FaTicketAlt, FaTimesCircle } from 'react-icons/fa';
import { downloadBookingHistory } from '../utils/bookingExport';

const UserDashboard = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        fetchBookings();
    }, [user, navigate]);

    const fetchBookings = async () => {
        try {
            const { data } = await api.get('/bookings/my');
            setBookings(data);
        } catch (error) {
            console.error('Error fetching bookings', error);
        } finally {
            setLoading(false);
        }
    };

    const cancelBooking = async (id) => {
        if (window.confirm('Are you sure you want to cancel this booking request?')) {
            try {
                await api.delete(`/bookings/${id}`);
                fetchBookings();
            } catch (error) {
                alert(error.response?.data?.message || 'Error cancelling booking');
            }
        }
    };

    if (loading) return <div className="surface-card h-[620px] animate-pulse" />;

    return (
        <div className="mx-auto w-full max-w-7xl">
            <div className="relative mb-9 flex flex-col items-center gap-5 overflow-hidden rounded-[2rem] bg-[#171a14] p-6 text-center text-white shadow-[0_30px_75px_rgba(24,30,18,0.16)] sm:flex-row sm:p-9 sm:text-left">
                <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/[0.08]" aria-hidden="true" />
                <div className="absolute -right-2 -top-12 hidden h-48 w-48 rounded-full border border-[#d7f45b]/20 sm:block" aria-hidden="true" />
                <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[22px] bg-[#d7f45b] text-2xl font-black text-neutral-950 shadow-[0_10px_30px_rgba(215,244,91,0.18)]">
                    {user?.name.charAt(0)}
                </div>
                <div className="relative">
                    <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.21em] text-[#d7f45b]">Your event space</p>
                    <h1 className="text-3xl font-black tracking-[-0.05em] sm:text-4xl">Welcome, {user?.name}</h1>
                    <p className="mt-2 text-sm text-white/60">
                        {bookings.length} booking {bookings.length === 1 ? 'request' : 'requests'}
                    </p>
                </div>
                <Link to="/" className="relative mt-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/15 sm:ml-auto sm:mt-0">
                    <FaTicketAlt size={13} /> Explore events <span aria-hidden="true">→</span>
                </Link>
            </div>

            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="mb-1 text-[0.63rem] font-black uppercase tracking-[0.2em] text-[#7b8960]">Your plans</p>
                    <h2 className="flex items-center gap-2.5 text-2xl font-black tracking-[-0.045em] text-neutral-950 sm:text-3xl">
                        <FaTicketAlt className="text-[#718b36]" /> My bookings
                    </h2>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => downloadBookingHistory(bookings, user)}
                        disabled={!bookings.length}
                        className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-xs font-bold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <FaDownload /> Download CSV
                    </button>
                    <span className="rounded-full border border-black/[0.06] bg-white px-4 py-2 text-xs font-bold text-neutral-500">
                        {bookings.length} total
                    </span>
                </div>
            </div>

            {bookings.length === 0 ? (
                <div className="surface-card px-6 py-16 text-center sm:py-20">
                    <div className="mx-auto mb-5 flex h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-[#f0f3e7] text-[#7c914e]">
                        <FaTicketAlt className="text-2xl" />
                    </div>
                    <p className="text-xl font-black tracking-tight text-neutral-900">Your next story starts here.</p>
                    <p className="mx-auto mb-7 mt-2 max-w-md text-sm leading-6 text-neutral-500">You haven’t booked any events yet. Explore what’s happening and save your seat.</p>
                    <Link to="/" className="primary-button">
                        Browse experiences <span className="ml-2" aria-hidden="true">→</span>
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {bookings.map((booking) => (
                        <div key={booking._id} className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-black/[0.055] bg-white shadow-[0_10px_30px_rgba(25,31,18,0.04)] transition hover:-translate-y-1 hover:shadow-[0_20px_48px_rgba(25,31,18,0.1)]">
                            <div className="flex-grow p-5 sm:p-6">
                                {booking.eventId ? (
                                    <>
                                        <div className="flex justify-between items-start mb-4">
                                            <h3 className="text-lg font-black leading-tight tracking-[-0.025em] text-gray-900">{booking.eventId.title}</h3>
                                            <div className="flex flex-col gap-1 items-end">
                                                <span className={`rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.13em] ${booking.status === 'confirmed' ? 'bg-[#edf5d9] text-[#55731e]' :
                                                    booking.status === 'cancelled' ? 'bg-red-50 text-red-700' :
                                                        'bg-amber-50 text-amber-700'
                                                    }`}>
                                                    {booking.status}
                                                </span>
                                                {booking.status !== 'cancelled' && (
                                                    <span className={`rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.13em] ${booking.paymentStatus === 'paid' ? 'bg-blue-50 text-blue-700' : 'bg-neutral-100 text-neutral-600'
                                                        }`}>
                                                        {booking.paymentStatus.replace('_', ' ')}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="mb-4 space-y-2.5 text-sm text-gray-500">
                                            <p><strong className="text-gray-700">Date:</strong> {new Date(booking.eventId.date).toLocaleDateString()}</p>
                                            <p><strong className="text-gray-700">Amount:</strong> {booking.amount === 0 ? 'Free' : `₹${booking.amount}`}</p>
                                            <p><strong className="text-gray-700">Requested:</strong> {new Date(booking.createdAt).toLocaleDateString()}</p>
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-red-500 italic">Event details unavailable (might have been deleted)</p>
                                )}
                            </div>
                            <div className="flex shrink-0 items-center justify-between border-t border-black/[0.045] bg-[#fafbf8] p-4">
                                {booking.eventId && booking.status !== 'cancelled' ? (
                                    <>
                                        <Link to={`/events/${booking.eventId._id}`} className="text-sm font-bold text-neutral-900 transition hover:text-[#66812b]">View event <span aria-hidden="true">→</span></Link>
                                        {booking.paymentStatus !== 'paid' && (
                                            <button
                                                onClick={() => cancelBooking(booking._id)}
                                                className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-red-500 transition hover:bg-red-50 hover:text-red-700"
                                            >
                                                <FaTimesCircle /> Cancel
                                            </button>
                                        )}
                                    </>
                                ) : (
                                    <div className="w-full text-center text-sm text-gray-500 italic">Booking Cancelled</div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default UserDashboard;