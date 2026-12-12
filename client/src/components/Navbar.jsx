import React, { useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { FaArrowRight, FaCompass, FaTicketAlt } from 'react-icons/fa';

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="site-nav sticky top-0 z-50 border-b border-black/[0.055] bg-[#fafbf7]/90 backdrop-blur-2xl">
            <div className="mx-auto max-w-[1480px] px-4 sm:px-6 lg:px-10">
                <div className="flex h-[72px] items-center justify-between gap-4 sm:h-[82px]">
                    <Link to="/" className="group flex items-center gap-3 text-neutral-950">
                        <span className="brand-mark relative flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#171a14] text-[#d7f45b] shadow-[0_7px_18px_rgba(20,24,17,0.16)] transition group-hover:-rotate-3 group-hover:scale-105">
                            <FaTicketAlt size={16} />
                        </span>
                        <span className="text-[17px] font-black tracking-[-0.05em] sm:text-xl">Event<span className="text-[#718b36]">Sphere</span></span>
                    </Link>
                    <div className="flex items-center gap-1.5 sm:gap-2.5">
                        <Link
                            to="/"
                            aria-current={location.pathname === '/' ? 'page' : undefined}
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${location.pathname === '/' ? 'bg-[#eef2e5] text-neutral-950' : 'text-neutral-600 hover:bg-white hover:text-neutral-950'}`}
                        >
                            <FaCompass className="text-[#839751]" size={13} /> Explore
                        </Link>
                        {user ? (
                            <>
                                <Link
                                    to={user.role === 'admin' ? '/admin' : '/dashboard'}
                                    aria-current={location.pathname === '/admin' || location.pathname === '/dashboard' ? 'page' : undefined}
                                    className={`rounded-full px-3 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${location.pathname === '/admin' || location.pathname === '/dashboard' ? 'bg-[#eef2e5] text-neutral-950' : 'text-neutral-600 hover:bg-white hover:text-neutral-950'}`}
                                >
                                    <span className="hidden sm:inline">{user.role === 'admin' ? 'Admin space' : 'My events'}</span>
                                    <span className="sm:hidden">Account</span>
                                </Link>
                                <span className="hidden h-8 w-px bg-black/[0.08] sm:block" aria-hidden="true" />
                                <button onClick={handleLogout} className="rounded-full border border-black/[0.08] bg-white/70 px-3.5 py-2.5 text-xs font-bold text-neutral-700 transition hover:border-black/15 hover:bg-white sm:px-4 sm:text-sm">Log out</button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" className="rounded-full px-3 py-2.5 text-xs font-bold text-neutral-600 transition hover:bg-white hover:text-neutral-950 sm:px-4 sm:text-sm">Sign in</Link>
                                <Link to="/register" className="group ml-1 inline-flex items-center gap-2 rounded-full bg-[#171a14] px-4 py-2.5 text-xs font-bold text-white shadow-[0_7px_18px_rgba(20,24,17,0.12)] transition hover:bg-[#30362a] sm:px-5 sm:text-sm">
                                    Get started <FaArrowRight className="transition group-hover:translate-x-0.5" size={11} />
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;