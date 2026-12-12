import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { register, verifyOTP } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (!showOTP) {
                await register(name, email, password);
                setShowOTP(true);
                setError('');
            } else {
                await verifyOTP(email, otp);
                navigate('/dashboard');
            }
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto flex min-h-[calc(100vh-150px)] w-full max-w-5xl items-center py-4">
            <div className="grid w-full overflow-hidden rounded-[2rem] border border-black/[0.055] bg-white shadow-[0_32px_90px_rgba(25,31,18,0.12)] lg:grid-cols-[0.95fr_1.05fr] lg:rounded-[2.4rem]">
                <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12 xl:p-14">
                    <div className="mb-8">
                        <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.2em] text-[#7b8960]">Join the crowd</p>
                        <h2 className="text-3xl font-black tracking-[-0.05em] text-neutral-950 sm:text-4xl">Create your account</h2>
                        <p className="mt-2 text-sm leading-6 text-neutral-500">Save your place at standout experiences.</p>
                    </div>

            {error && <div role="alert" className="mb-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-600">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-5">
                {!showOTP ? (
                    <>
                        <div>
                            <label className="mb-2 block text-sm font-bold text-neutral-700">Full name</label>
                            <input
                                type="text"
                                required
                                className="field"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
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
                        </div>
                    </>
                ) : (
                    <div>
                        <p className="mb-4 rounded-2xl border border-[#dce8bd] bg-[#f3f7e9] p-4 text-sm text-[#526b2b]">
                            An OTP has been sent to your email. Please verify your account.
                        </p>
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
                    className="primary-button mt-4 w-full"
                >
                    {loading ? 'Processing...' : (showOTP ? 'Verify & Complete' : 'Sign Up')}
                </button>
            </form>

            {!showOTP && (
                <p className="mt-6 text-center text-sm text-neutral-500">
                    Already have an account? <Link to="/login" className="font-black text-[#617d2a] transition hover:text-neutral-950">Sign in</Link>
                </p>
            )}
                </div>
                <div className="relative hidden min-h-[650px] overflow-hidden bg-neutral-950 lg:block">
                    <div className="absolute inset-0 scale-[1.02] bg-[url('https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=85&w=1400&auto=format&fit=crop')] bg-cover bg-center opacity-60"></div>
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,12,9,0.08)_0%,rgba(10,12,9,0.18)_40%,rgba(10,12,9,0.92)_100%)]"></div>
                    <div className="absolute left-8 top-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/20 px-4 py-2 text-[0.62rem] font-black uppercase tracking-[0.2em] text-white/85 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#d7f45b]" /> A better kind of going out
                    </div>
                    <div className="absolute bottom-12 left-10 right-10">
                        <p className="mb-3 text-[0.65rem] font-black uppercase tracking-[0.22em] text-[#d7f45b]">Plan. Book. Experience.</p>
                        <p className="max-w-md text-5xl font-black leading-[0.98] tracking-[-0.055em] text-white">Find your kind of event.</p>
                        <p className="mt-4 max-w-sm text-sm leading-6 text-white/60">A little discovery can turn into a story you’ll tell for years.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;