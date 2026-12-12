import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { getEventImageUrl } from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import { FaCalendarAlt, FaMapMarkerAlt, FaChair, FaMoneyBillWave } from 'react-icons/fa';

const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const hour = hours % 12 || 12;
    return `${hour}:${String(minutes).padStart(2, '0')} ${period}`;
};

const EventDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [bookingRequested, setBookingRequested] = useState(false);
    const [hasConfirmedBooking, setHasConfirmedBooking] = useState(false);
    const [otp, setOtp] = useState('');
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [reviews, setReviews] = useState([]);
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState('');

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const { data } = await api.get(`/events/${id}`);
                setEvent(data);
                const reviewsRes = await api.get(`/reviews/${id}`);
                setReviews(reviewsRes.data);
                if (user && data.status === 'completed') {
                    const bookingsRes = await api.get('/bookings/my');
                    setHasConfirmedBooking(bookingsRes.data.some(
                        booking => booking.status === 'confirmed' && booking.eventId?._id === id
                    ));
                }
            } catch (err) {
                console.error('Error loading event details:', err);
                setError(err.response?.data?.message || 'Failed to load event details.');
            } finally {
                setLoading(false);
            }
        };
        fetchEvent();
    }, [id, user]);

    const handleBooking = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        setBookingLoading(true);
        setError('');
        setSuccessMsg('');

        try {
            if (!showOTP) {
                await api.post('/bookings/send-otp');
                setShowOTP(true);
                setSuccessMsg('A verification code was sent to your email.');
            } else {
                await api.post('/bookings', { eventId: event._id, otp });
                setShowOTP(false);
                setOtp('');
                setSuccessMsg('Registration requested. Awaiting admin confirmation.');
                setBookingRequested(true);
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Booking failed');
        } finally {
            setBookingLoading(false);
        }
    };

    const handleReview = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/reviews/${event._id}`, { rating: reviewRating, comment: reviewComment });
            const reviewsRes = await api.get(`/reviews/${event._id}`);
            setReviews(reviewsRes.data);
            setSuccessMsg('Your review was saved.');
        } catch (err) {
            setError(err.response?.data?.message || 'Could not save review');
        }
    };

    if (loading) return <div className="surface-card mx-auto mt-8 h-[560px] animate-pulse" />;
    if (error && !event) return <div className="surface-card mx-auto mt-8 py-20 text-center text-lg font-bold text-red-500">{error || 'Event not found'}</div>;

    const isSoldOut = event.availableSeats <= 0;
    const isUnavailable = isSoldOut || event.status !== 'published';
    const bookedSeats = Math.max(0, event.totalSeats - event.availableSeats);

    return (
        <div className="mx-auto w-full max-w-7xl">
            <div className="relative mb-7 h-[380px] overflow-hidden rounded-[2rem] bg-neutral-950 shadow-[0_32px_85px_rgba(20,24,17,0.2)] sm:h-[500px] sm:rounded-[2.5rem]">
                {event.image ? (
                    <img src={getEventImageUrl(event.image)} alt={event.title} className="h-full w-full object-cover" />
                ) : (
                    <div className="flex h-full items-center justify-center bg-[linear-gradient(135deg,#262626,#090909)] text-5xl font-black uppercase tracking-widest text-white/30">
                        {event.category}
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/15 to-black/5"></div>
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-12">
                    <div className="mb-4 inline-flex rounded-full border border-[#d9ff43]/30 bg-[#d9ff43] px-3.5 py-1.5 text-[0.63rem] font-black uppercase tracking-[0.18em] text-neutral-950 shadow-lg">
                        {event.category}
                    </div>
                    <h1 className="max-w-4xl text-4xl font-black leading-[0.98] tracking-[-0.055em] text-white sm:text-6xl lg:text-7xl">{event.title}</h1>
                </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_390px]">
                <div className="surface-card p-6 sm:p-9">
                    <p className="mb-3 text-[0.65rem] font-black uppercase tracking-[0.2em] text-[#7b8960]">The experience</p>
                    <h2 className="mb-4 text-2xl font-black tracking-[-0.04em] text-neutral-950 sm:text-3xl">About this event</h2>
                    <p className="max-w-3xl text-base leading-8 text-neutral-600">{event.description}</p>
                    </div>

                    <aside className="surface-card h-fit p-6 sm:p-7 lg:sticky lg:top-28">
                        <p className="mb-1 text-[0.63rem] font-black uppercase tracking-[0.2em] text-[#7b8960]">Save your spot</p>
                        <h2 className="mb-6 text-2xl font-black tracking-[-0.045em] text-neutral-950">Booking details</h2>

                        <div className="mb-8 space-y-3">
                            <div className="flex items-center gap-4 text-gray-600">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#f0f3e7] text-[#637b31]">
                                    <FaMoneyBillWave />
                                </div>
                                <div>
                                    <p className="text-[0.62rem] font-black uppercase tracking-[0.15em] text-gray-400">Ticket price</p>
                                    <p className="text-lg font-black tracking-tight text-gray-900">{event.ticketPrice === 0 ? <span className="text-[#638329]">Free</span> : `₹${event.ticketPrice}`}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 text-gray-600">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#f0f3e7] text-[#637b31]">
                                    <FaChair />
                                </div>
                                <div>
                                    <p className="text-[0.62rem] font-black uppercase tracking-[0.15em] text-gray-400">Availability</p>
                                    <p className="font-bold text-gray-900">
                                        <span className={event.availableSeats < 10 ? 'text-orange-500' : ''}>{event.availableSeats} seats available</span>
                                    </p>
                                    <p className="text-xs font-medium text-gray-500">{bookedSeats} booked of {event.totalSeats}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 text-gray-600">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#f0f3e7] text-[#637b31]">
                                    <FaCalendarAlt />
                                </div>
                                <div>
                                    <p className="text-[0.62rem] font-black uppercase tracking-[0.15em] text-gray-400">Date</p>
                                    <p className="font-bold text-gray-900">{new Date(event.date).toLocaleDateString()}</p>
                                    {event.startTime && event.endTime && (
                                        <p className="font-bold text-gray-800">{formatTime(event.startTime)} - {formatTime(event.endTime)}</p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-4 text-gray-600">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#f0f3e7] text-[#637b31]">
                                    <FaMapMarkerAlt />
                                </div>
                                <div>
                                    <p className="text-[0.62rem] font-black uppercase tracking-[0.15em] text-gray-400">Location</p>
                                    <p className="font-bold text-gray-900">{event.location}</p>
                                </div>
                            </div>
                            {user && event.status === 'completed' && hasConfirmedBooking && (
                                <form onSubmit={handleReview} className="mt-10 border-t border-gray-100 pt-8">
                                    <h2 className="mb-4 text-xl font-black tracking-tight text-gray-900">Leave a review</h2>
                                    <div className="flex flex-col sm:flex-row gap-4 mb-4">
                                        <select value={reviewRating} onChange={e => setReviewRating(Number(e.target.value))} className="field sm:max-w-40">
                                            {[5, 4, 3, 2, 1].map(rating => <option key={rating} value={rating}>{rating} stars</option>)}
                                        </select>
                                        <input value={reviewComment} onChange={e => setReviewComment(e.target.value)} placeholder="Share your feedback" className="field flex-1" />
                                        <button type="submit" className="primary-button">Submit review</button>
                                    </div>
                                </form>
                            )}
                            {reviews.length > 0 && (
                                <div className="mt-8">
                                    <h2 className="mb-4 text-xl font-black tracking-tight text-gray-900">
                                        Reviews ({(reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)} / 5)
                                    </h2>
                                    <div className="space-y-3">
                                        {reviews.map(review => (
                                            <div key={review._id} className="rounded-2xl border border-black/[0.05] bg-[#f8f9f4] p-4">
                                                <div className="flex justify-between mb-2">
                                                    <strong>{review.user?.name || 'Attendee'}</strong>
                                                    <span className="text-sm text-gray-600">{review.rating} / 5</span>
                                                </div>
                                                {review.comment && <p className="text-gray-600">{review.comment}</p>}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {showOTP && (
                            <div className="mb-4">
                                <label htmlFor="booking-otp" className="mb-2 block text-sm font-bold text-neutral-700">
                                    Email verification code
                                </label>
                                <input
                                    id="booking-otp"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    pattern="[0-9]{6}"
                                    required
                                    placeholder="Enter 6-digit code"
                                    className="field text-center text-lg font-black tracking-[0.3em]"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    maxLength={6}
                                />
                            </div>
                        )}

                        <button
                            onClick={handleBooking}
                            disabled={isUnavailable || bookingLoading || bookingRequested || (showOTP && otp.length !== 6)}
                            className={`w-full rounded-xl px-6 py-4 text-sm font-black transition ${isUnavailable || bookingRequested || (showOTP && otp.length !== 6)
                                ? 'cursor-not-allowed bg-neutral-100 text-neutral-400'
                                : 'bg-[#171a14] text-white shadow-[0_10px_24px_rgba(20,24,17,0.14)] hover:-translate-y-0.5 hover:bg-[#30362a] hover:shadow-lg'
                                }`}
                        >
                            {bookingLoading ? 'Processing...' : (bookingRequested ? 'Request Sent' : (showOTP ? 'Verify code & register' : (event.status === 'completed' ? 'Event Completed' : (event.status === 'draft' ? 'Event Not Published' : (isSoldOut ? 'Sold Out' : 'Confirm Registration')))))}
                        </button>
                        {error && <p className="text-red-500 mt-4 text-center font-medium bg-red-50 p-2 rounded">{error}</p>}
                        {successMsg && <p className="text-green-600 mt-4 text-center font-medium bg-green-50 p-2 rounded">{successMsg}</p>}
                    </aside>
                </div>
        </div>
    );
};

export default EventDetail;