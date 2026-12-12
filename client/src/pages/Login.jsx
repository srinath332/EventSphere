import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login, verifyOTP } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (!showOTP) {
                const data = await login(email, password);
                if (data.role === 'admin') navigate('/admin');
                else navigate('/dashboard');
            } else {
                const data = await verifyOTP(email, otp);
                if (data.role === 'admin') navigate('/admin');
                else navigate('/dashboard');
            }
        } catch (err) {
            if (err.needsVerification) {
                setShowOTP(true);
                setError('Account not verified. A new OTP has been sent to your email.');
            } else {
                setError(err.message || err);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto flex min-h-[calc(100vh-150px)] w-full max-w-5xl items-center py-4">
            <div className="grid w-full overflow-hidden rounded-[2rem] border border-black/[0.055] bg-white shadow-[0_32px_90px_rgba(25,31,18,0.12)] lg:grid-cols-[1.05fr_0.95fr] lg:rounded-[2.4rem]">
                <div className="relative hidden min-h-[650px] overflow-hidden bg-neutral-950 lg:block">
                    <div className="absolute inset-0 scale-[1.02] bg-[url('https://images.unsplash.com/photo-1506157786151-b8491531f063?q=85&w=1400&auto=format&fit=crop')] bg-cover bg-center opacity-60"></div>
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,12,9,0.08)_0%,rgba(10,12,9,0.18)_40%,rgba(10,12,9,0.92)_100%)]"></div>
                    <div className="absolute left-8 top-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/20 px-4 py-2 text-[0.62rem] font-black uppercase tracking-[0.2em] text-white/85 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#d7f45b]" /> EventSphere
                    </div>
                    <div className="absolute bottom-12 left-10 right-10">
                        <p className="mb-3 text-[0.65rem] font-black uppercase tracking-[0.22em] text-[#d7f45b]">Your next memory</p>
                        <p className="max-w-md text-5xl font-black leading-[0.98] tracking-[-0.055em] text-white">Be where it happens.</p>
                        <p className="mt-4 max-w-sm text-sm leading-6 text-white/60">Find your people. Discover your next favorite thing.</p>
                    </div>
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12 xl:p-14">
                    <div className="mb-8">
                        <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.2em] text-[#7b8960]">Member access</p>
                        <h2 className="text-3xl font-black tracking-[-0.05em] text-neutral-950 sm:text-4xl">Welcome back</h2>
                        <p className="mt-2 text-sm leading-6 text-neutral-500">Sign in to manage your events and bookings.</p>
                    </div>

            {error && <div role="alert" className="mb-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-600">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-5">
                {!showOTP ? (
                    <>
                        <div>
                            <label className="mb-2 block text-sm font-bold text-neutral-700">Email address</label>
                            <input
                                type="email"
                                required
                                className="field"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-bold text-neutral-700">Password</label>
                            <input
                                type="password"
                                required
                                className="field"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <div className="text-right mt-2">
                                <Link to="/forgot-password" className="text-sm font-bold text-[#69852f] transition hover:text-neutral-950">
                                    Forgot password?
                                </Link>
                            </div>
                        </div>
                    </>
                ) : (
                    <div>
                        <label className="mb-2 block text-sm font-bold text-neutral-700">Verification code</label>
                        <input
                            type="text"
                            required
                            placeholder="6-digit code"
                            className="field text-center text-lg font-black tracking-[0.3em]"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength="6"
                        />
                    </div>
                )}
                <button
                    type="submit"
                    disabled={loading}
                    className="primary-button w-full"
                >
                    {loading ? 'Processing...' : (showOTP ? 'Verify OTP & Log In' : 'Sign In')}
                </button>
            </form>

            <p className="mt-8 text-center text-sm text-neutral-500">
                New to EventSphere? <Link to="/register" className="font-black text-[#617d2a] transition hover:text-neutral-950">Create account</Link>
            </p>
                </div>
            </div>
        </div>
    );
};

export default Login;