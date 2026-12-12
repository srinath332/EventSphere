import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getEventImageUrl } from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import { downloadEventCalendarFile, getGoogleCalendarUrl } from '../utils/calendar';
import { FaArrowRight, FaCalendarAlt, FaMapMarkerAlt, FaSearch, FaRegClock, FaTicketAlt, FaShieldAlt, FaHeart, FaRegHeart, FaSlidersH } from 'react-icons/fa';

const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const hour = hours % 12 || 12;
    return `${hour}:${String(minutes).padStart(2, '0')} ${period}`;
};

const Home = () => {
    const { user } = useContext(AuthContext);
    const [events, setEvents] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [favoriteIds, setFavoriteIds] = useState([]);
    const [favoritesLoading, setFavoritesLoading] = useState(false);
    const [favoritesOnly, setFavoritesOnly] = useState(false);
    const [actionError, setActionError] = useState('');
    const [filters, setFilters] = useState({
        category: '',
        startDate: '',
        endDate: '',
        location: '',
        minPrice: '',
        maxPrice: '',
        sort: 'date'
    });

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const { data } = await api.get('/events');
                setEvents(data);
                setLoadError('');
            } catch (error) {
                console.error('Error fetching events:', error);
                setLoadError(error.response?.data?.message || 'Unable to load events right now.');
            } finally {
                setLoading(false);
            }
        };
        fetchEvents();
    }, []);

    useEffect(() => {
        let isMounted = true;
        if (!user) {
            setFavoriteIds([]);
            setFavoritesLoading(false);
            setFavoritesOnly(false);
            return () => { isMounted = false; };
        }

        const fetchFavorites = async () => {
            setFavoritesLoading(true);
            try {
                const { data } = await api.get('/favorites');
                if (isMounted) setFavoriteIds(data);
            } catch (error) {
                console.error('Error fetching favorites:', error);
                if (isMounted) setActionError(error.response?.data?.message || 'Unable to load your favorites.');
            } finally {
                if (isMounted) setFavoritesLoading(false);
            }
        };
        fetchFavorites();

        return () => { isMounted = false; };
    }, [user]);

    const categories = useMemo(
        () => [...new Set(events.map(event => event.category).filter(Boolean))]
            .sort((left, right) => left.localeCompare(right)),
        [events]
    );

    const visibleEvents = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase();
        const normalizedLocation = filters.location.trim().toLocaleLowerCase();
        const favoriteSet = new Set(favoriteIds);
        const filtered = events.filter(event => {
            const eventDate = String(event.date).slice(0, 10);
            const price = Number(event.ticketPrice) || 0;
            const matchesSearch = !normalizedSearch
                || [event.title, event.location, event.category]
                    .some(value => String(value || '').toLocaleLowerCase().includes(normalizedSearch));
            const matchesLocation = !normalizedLocation
                || String(event.location || '').toLocaleLowerCase().includes(normalizedLocation);

            return matchesSearch
                && matchesLocation
                && (!filters.category || event.category === filters.category)
                && (!filters.startDate || eventDate >= filters.startDate)
                && (!filters.endDate || eventDate <= filters.endDate)
                && (filters.minPrice === '' || price >= Number(filters.minPrice))
                && (filters.maxPrice === '' || price <= Number(filters.maxPrice))
                && (!favoritesOnly || favoriteSet.has(event._id));
        });

        return filtered.sort((left, right) => {
            const leftIsFavorite = favoriteSet.has(left._id);
            const rightIsFavorite = favoriteSet.has(right._id);
            if (leftIsFavorite !== rightIsFavorite) {
                return leftIsFavorite ? -1 : 1;
            }
            if (filters.sort === 'popularity') {
                const leftBooked = Math.max(0, left.totalSeats - left.availableSeats);
                const rightBooked = Math.max(0, right.totalSeats - right.availableSeats);
                if (leftBooked !== rightBooked) return rightBooked - leftBooked;
            }
            return new Date(left.date).getTime() - new Date(right.date).getTime();
        });
    }, [events, favoriteIds, favoritesOnly, filters, search]);

    const updateFilter = (key, value) => {
        setFilters(current => ({ ...current, [key]: value }));
    };

    const toggleFavorite = async (eventId) => {
        setActionError('');
        const isFavorite = favoriteIds.includes(eventId);
        try {
            const { data } = await api.request({
                method: isFavorite ? 'delete' : 'post',
                url: `/favorites/${eventId}`
            });
            setFavoriteIds(data);
        } catch (error) {
            console.error('Error updating favorite:', error);
            setActionError(error.response?.data?.message || 'Unable to update your favorites.');
        }
    };

    const clearFilters = () => {
        setFilters({
            category: '',
            startDate: '',
            endDate: '',
            location: '',
            minPrice: '',
            maxPrice: '',
            sort: 'date'
        });
        setSearch('');
    };

    return (
        <div className="flex flex-1 flex-col">
            {/* Hero */}
            <div className="relative mb-10 min-h-[490px] overflow-hidden rounded-[2rem] bg-[#11140f] text-white shadow-[0_32px_90px_rgba(21,27,15,0.2)] sm:min-h-[550px] sm:rounded-[2.5rem]">
                <div className="absolute inset-0 scale-[1.02] bg-[url('https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=85&w=2400&auto=format&fit=crop')] bg-cover bg-center opacity-50"></div>
                <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(13,16,12,0.98)_0%,rgba(13,16,12,0.79)_48%,rgba(13,16,12,0.2)_100%)]"></div>
                <div className="absolute -right-24 -top-24 h-[26rem] w-[26rem] rounded-full border border-[#d9ff43]/15 sm:right-12 sm:top-10"></div>
                <div className="absolute -right-10 top-20 hidden h-72 w-72 rounded-full border border-white/10 sm:block"></div>
                <div className="absolute bottom-8 right-10 hidden w-[280px] rounded-2xl border border-white/15 bg-black/25 p-5 backdrop-blur-md lg:block">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#d9ff43]">Every hour, a new memory</p>
                    <p className="mt-2 text-base font-semibold leading-7 text-white/85">From daytime meetups to late-night celebrations, find your next unforgettable moment.</p>
                </div>
                <div className="relative z-10 flex min-h-[490px] max-w-4xl flex-col justify-center px-6 py-12 sm:min-h-[550px] sm:px-12 lg:px-16">
                    <div className="mb-6 flex items-center gap-3">
                        <span className="h-2 w-2 rounded-full bg-[#d9ff43] shadow-[0_0_16px_rgba(217,255,67,0.8)]"></span>
                        <span className="text-[0.68rem] font-black uppercase tracking-[0.24em] text-[#d9ff43]">Live experiences, curated</span>
                    </div>
                    <h1 className="max-w-3xl text-[3.4rem] font-black leading-[0.91] tracking-[-0.065em] sm:text-7xl lg:text-[5.6rem]">
                        Go where the<br /><span className="text-[#d9ff43]">energy is.</span>
                    </h1>
                    <p className="mt-6 max-w-xl text-base leading-7 text-white/70 sm:text-lg sm:leading-8">
                        Discover standout concerts, conferences and gatherings—then reserve your place in seconds.
                    </p>
                    <div className="group mt-8 flex max-w-2xl items-center rounded-2xl border border-white/15 bg-white p-2 shadow-[0_18px_50px_rgba(0,0,0,0.28)] transition focus-within:ring-4 focus-within:ring-[#d9ff43]/20 sm:rounded-full">
                        <input
                            type="text"
                            placeholder="Search events, places or experiences"
                            className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm font-semibold text-neutral-900 outline-none placeholder:font-medium placeholder:text-neutral-400 sm:px-5 sm:text-base"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <span aria-hidden="true" className="mr-1 hidden h-10 w-10 items-center justify-center rounded-full bg-[#20251a] text-white sm:inline-flex">
                            <FaSearch size={16} />
                        </span>
                    </div>
                    <a href="#event-listings" className="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white/85 backdrop-blur transition hover:border-[#d9ff43]/50 hover:bg-[#d9ff43] hover:text-neutral-950">
                        Explore upcoming events <span aria-hidden="true">↓</span>
                    </a>
                </div>
            </div>

            <div className="mb-14 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                    [FaRegClock, 'Instant reservations', 'Secure your place in a few taps'],
                    [FaTicketAlt, 'One place for every ticket', 'Access all your bookings in one dashboard'],
                    [FaShieldAlt, 'Protected checkout', 'Verified accounts and secure OTP confirmation'],
                ].map(([Icon, title, copy]) => (
                    <div key={title} className="group rounded-2xl border border-black/[0.055] bg-white/75 p-5 shadow-[0_8px_24px_rgba(28,34,22,0.025)] transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_14px_32px_rgba(28,34,22,0.06)] sm:p-6">
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#f0f3e7] text-[#627d2b] transition group-hover:bg-[#d7f45b] group-hover:text-[#20251a]">
                            <Icon size={16} />
                        </div>
                        <h3 className="text-sm font-black tracking-tight text-neutral-950">{title}</h3>
                        <p className="mt-1 text-sm leading-6 text-neutral-500">{copy}</p>
                    </div>
                ))}
            </div>

            <div id="event-listings" className="mb-7 flex scroll-mt-28 flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="mb-2 text-[0.68rem] font-black uppercase tracking-[0.21em] text-[#778265]">Discover what's ahead</p>
                    <h2 className="text-3xl font-black tracking-[-0.055em] text-neutral-950 sm:text-[2.65rem]">{favoritesOnly ? 'Your favorites' : 'Upcoming events'}</h2>
                </div>
                <div className="rounded-full border border-black/[0.07] bg-white px-4 py-2 text-xs font-bold text-neutral-500 shadow-sm">
                    {visibleEvents.length} {visibleEvents.length === 1 ? 'event' : 'events'}
                </div>
            </div>

            <section className="relative mb-9 overflow-hidden rounded-[1.75rem] border border-[#e5e9dd] bg-white shadow-[0_18px_50px_rgba(31,39,22,0.07)]" aria-label="Filter and sort events">
                <header className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden bg-[#171a14] px-5 py-5 text-white sm:px-7 sm:py-6">
                    <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-32 h-72 w-72 rounded-full border border-white/[0.07]"></div>
                    <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-24 h-56 w-56 rounded-full border border-[#d7f45b]/15"></div>
                    <div className="relative z-10">
                        <p className="flex items-center gap-2 text-[0.62rem] font-black uppercase tracking-[0.2em] text-[#d7f45b]">
                            <FaSlidersH size={11} /> Curate your plans
                        </p>
                        <h3 className="mt-2 text-xl font-black tracking-[-0.04em] sm:text-2xl">Find your event</h3>
                        <p className="mt-1 text-sm text-white/60">Choose what matters and discover something worth showing up for.</p>
                    </div>
                    <div className="relative z-10 flex flex-wrap items-center gap-2">
                        {user ? (
                            <button
                                type="button"
                                onClick={() => setFavoritesOnly(value => !value)}
                                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-extrabold shadow-sm transition ${favoritesOnly ? 'border-[#d7f45b] bg-[#d7f45b] text-neutral-950' : 'border-white/15 bg-white/[0.07] text-white hover:border-[#d7f45b]/60 hover:bg-white/[0.12]'}`}
                            >
                                {favoritesOnly ? <FaHeart /> : <FaRegHeart />}
                                {favoritesOnly ? 'Show all events' : 'Favorites only'}
                            </button>
                        ) : (
                            <Link to="/login" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2.5 text-xs font-extrabold text-white transition hover:border-[#d7f45b]/60 hover:bg-white/[0.12]">
                                <FaRegHeart />
                                Sign in to save favorites
                            </Link>
                        )}
                        <button type="button" onClick={clearFilters} className="rounded-full px-4 py-2.5 text-xs font-bold text-white/65 transition hover:bg-white/10 hover:text-white">
                            Clear filters
                        </button>
                    </div>
                </header>
                <div className="relative p-5 sm:p-7">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-black uppercase tracking-[0.16em] text-neutral-500">Refine your search</p>
                        <p className="text-xs font-medium text-neutral-400">Adjust any detail to narrow the list</p>
                    </div>
                    <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
                        <label className="filter-field">
                            Category
                            <select value={filters.category} onChange={event => updateFilter('category', event.target.value)} className="filter-control">
                                <option value="">All categories</option>
                                {categories.map(category => <option key={category} value={category}>{category}</option>)}
                            </select>
                        </label>
                        <label className="filter-field">
                            Location
                            <input value={filters.location} onChange={event => updateFilter('location', event.target.value)} placeholder="Any location" className="filter-control" />
                        </label>
                        <label className="filter-field">
                            From
                            <input type="date" value={filters.startDate} onChange={event => updateFilter('startDate', event.target.value)} className="filter-control" />
                        </label>
                        <label className="filter-field">
                            To
                            <input type="date" value={filters.endDate} min={filters.startDate || undefined} onChange={event => updateFilter('endDate', event.target.value)} className="filter-control" />
                        </label>
                        <label className="filter-field">
                            Minimum price
                            <input type="number" min="0" value={filters.minPrice} onChange={event => updateFilter('minPrice', event.target.value)} placeholder="₹0" className="filter-control" />
                        </label>
                        <label className="filter-field">
                            Maximum price
                            <input type="number" min="0" value={filters.maxPrice} onChange={event => updateFilter('maxPrice', event.target.value)} placeholder="No limit" className="filter-control" />
                        </label>
                        <label className="filter-field">
                            Sort by
                            <select value={filters.sort} onChange={event => updateFilter('sort', event.target.value)} className="filter-control">
                                <option value="date">Soonest date</option>
                                <option value="popularity">Popularity</option>
                            </select>
                        </label>
                    </div>
                    {favoritesOnly && favoritesLoading && <p className="mt-4 text-xs font-semibold text-neutral-500">Loading favorites…</p>}
                    {actionError && <p role="alert" className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{actionError}</p>}
                </div>
            </section>

            {loading ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((item) => (
                        <div key={item} className="h-[430px] animate-pulse rounded-[1.25rem] border border-black/[0.06] bg-white" />
                    ))}
                </div>
            ) : loadError ? (
                <div role="alert" className="surface-card py-20 text-center">
                    <p className="text-lg font-black text-neutral-900">Events couldn’t be loaded</p>
                    <p className="mt-2 text-sm text-red-600">{loadError}</p>
                </div>
            ) : visibleEvents.length === 0 ? (
                <div className="surface-card py-20 text-center">
                    <p className="text-lg font-black text-neutral-900">{favoritesOnly && !favoriteIds.length ? 'No favorites saved yet' : 'No matching events'}</p>
                    <p className="mt-2 text-sm text-neutral-500">{favoritesOnly && !favoriteIds.length ? 'Tap the heart on an event to keep it here.' : 'Try adjusting your search or filters.'}</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {visibleEvents.map(event => {
                        const bookedSeats = Math.max(0, event.totalSeats - event.availableSeats);
                        const bookedPercent = event.totalSeats > 0
                            ? Math.min((bookedSeats / event.totalSeats) * 100, 100)
                            : 0;
                        const isFavorite = favoriteIds.includes(event._id);
                        return (
                            <article key={event._id} className="group flex flex-col overflow-hidden rounded-[1.55rem] border border-black/[0.055] bg-white shadow-[0_10px_30px_rgba(25,31,18,0.04)] transition duration-300 hover:-translate-y-1.5 hover:border-black/[0.1] hover:shadow-[0_24px_58px_rgba(25,31,18,0.12)]">
                                        <div className="relative h-60 overflow-hidden bg-[#e7e9e1]">
                                    {event.image ? (
                                        <img src={getEventImageUrl(event.image)} alt={event.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#262626,#090909)] text-2xl font-black uppercase tracking-widest text-white/40">
                                            {event.category || 'Event'}
                                        </div>
                                    )}
                                    <div className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/95 px-3.5 py-2 text-[0.68rem] font-black text-neutral-900 shadow-[0_6px_18px_rgba(0,0,0,0.1)] backdrop-blur">
                                        {event.ticketPrice === 0 ? 'FREE' : `₹${event.ticketPrice}`}
                                    </div>
                                    {user && (
                                        <button
                                            type="button"
                                            onClick={() => toggleFavorite(event._id)}
                                            aria-label={isFavorite ? `Remove ${event.title} from favorites` : `Save ${event.title} to favorites`}
                                            aria-pressed={isFavorite}
                                            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/95 text-rose-600 shadow-[0_6px_18px_rgba(0,0,0,0.1)] transition hover:scale-105"
                                        >
                                            {isFavorite ? <FaHeart /> : <FaRegHeart />}
                                        </button>
                                    )}
                                </div>
                                <div className="flex flex-1 flex-col p-5 sm:p-6">
                                    <p className="mb-2 text-[0.62rem] font-black uppercase tracking-[0.2em] text-[#778265]">{event.category || 'Event'}</p>
                                    <h2 className="mb-4 line-clamp-2 text-[1.28rem] font-black leading-tight tracking-[-0.035em] text-neutral-950">{event.title}</h2>
                                    <div className="mb-5 space-y-3 text-[0.83rem] font-medium text-neutral-500">
                                        <div className="flex items-center gap-2">
                                            <FaCalendarAlt className="text-neutral-400" />
                                            <span>{new Date(event.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                        </div>
                                        {event.startTime && event.endTime && (
                                            <div className="flex items-center gap-2">
                                                <FaRegClock className="text-neutral-400" />
                                                <span>{formatTime(event.startTime)} - {formatTime(event.endTime)}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <FaMapMarkerAlt className="text-neutral-400" />
                                            <span className="truncate">{event.location}</span>
                                        </div>
                                    </div>
                                    <div className="mt-auto border-t border-black/[0.055] pt-4">
                                        <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-[#edf0e7]">
                                            <div className="h-full rounded-full bg-[#859e42]" style={{ width: `${bookedPercent}%` }}></div>
                                        </div>
                                        <p className="mb-4 text-xs font-semibold text-neutral-400">{event.availableSeats} seats remaining</p>
                                        <Link to={`/events/${event._id}`} className="flex w-full items-center justify-between rounded-xl bg-[#171a14] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#30362a]">
                                            View event <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 leading-none transition group-hover:translate-x-0.5 group-hover:bg-[#d7f45b] group-hover:text-[#171a14]" aria-hidden="true"><FaArrowRight size={15} /></span>
                                        </Link>
                                        <div className="mt-3 flex items-center justify-between gap-3 text-xs font-bold">
                                            <a href={getGoogleCalendarUrl(event)} target="_blank" rel="noreferrer" className="text-neutral-600 underline decoration-neutral-300 underline-offset-4 hover:text-neutral-950">
                                                Google Calendar
                                            </a>
                                            <button type="button" onClick={() => {
                                                try {
                                                    downloadEventCalendarFile(event);
                                                    setActionError('');
                                                } catch (error) {
                                                    setActionError(error.message);
                                                }
                                            }} className="text-neutral-600 underline decoration-neutral-300 underline-offset-4 hover:text-neutral-950">
                                                Download .ics
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Footer Section */}
            <footer className="mt-16 border-t border-black/[0.07] pb-4 pt-8">
                <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-950 text-[#d9ff43]">
                            <FaTicketAlt size={12} />
                        </span>
                        <span className="font-black text-neutral-950">EventSphere</span>
                    </div>
                    <p className="text-xs font-semibold text-neutral-400">
                        &copy; {new Date().getFullYear()} EventSphere. Discover. Attend. Remember.
                    </p>
                </div>
            </footer>
        </div>
    );
};

export default Home;