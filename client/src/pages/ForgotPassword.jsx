import React, { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiEye, FiEyeOff, FiLock } from 'react-icons/fi';
import { AuthContext } from '../context/AuthContext';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [step, setStep] = useState('email');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const { requestPasswordReset, verifyPasswordResetOTP, resetPassword } = useContext(AuthContext);

    const handleRequestCode = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');
        setMessage('');

        try {
            const result = await requestPasswordReset(email);
            setMessage(result.message);
            setStep('otp');
        } catch (requestError) {
            setError(requestError.message || requestError);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyCode = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');

        try {
            const result = await verifyPasswordResetOTP(email, otp);
            setMessage(result.message);
            setStep('password');
        } catch (verifyError) {
            setError(verifyError.message || verifyError);
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (event) => {
        event.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);
        try {
            const result = await resetPassword(email, password);
            setMessage(result.message);
            setStep('complete');
        } catch (resetError) {
            setError(resetError.message || resetError);
        } finally {
            setLoading(false);
        }
    };

    const handleResendCode = async () => {
        setLoading(true);
        setError('');
        setOtp('');

        try {
            const result = await requestPasswordReset(email);
            setMessage(result.message);
        } catch (requestError) {
            setError(requestError.message || requestError);
        } finally {
            setLoading(false);
        }
    };

    const title = step === 'email'
        ? 'Forgot password?'
        : step === 'otp'
            ? 'Check your email'
            : step === 'password'
                ? 'Choose a new password'
                : 'Password updated';

    return (
        <div className="mx-auto flex min-h-[calc(100vh-150px)] w-full max-w-lg items-center py-8">
        <div className="surface-card w-full p-6 sm:p-9">
            <div className="mb-8 text-center">
                <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#f0f3e7] text-[#657d32]">
                    <FiLock size={18} />
                </div>
                <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.2em] text-[#7b8960]">Account recovery</p>
                <h2 className="mb-2 text-3xl font-black tracking-[-0.05em] text-neutral-950">{title}</h2>
                <p className="text-sm leading-6 text-neutral-500">
                    {step === 'email' && 'Enter your email and we’ll send you a verification code.'}
                    {step === 'otp' && `Enter the 6-digit code sent to ${email}. It expires in 5 minutes.`}
                    {step === 'password' && 'Your code is verified. Enter your new password below.'}
                    {step === 'complete' && 'You can now sign in with your new password.'}
                </p>
            </div>

            {message && (
                <div role="status" className="mb-6 rounded-2xl border border-[#dce8bd] bg-[#f3f7e9] p-4 text-center text-sm font-medium text-[#526b2b]">
                    {message}
                </div>
            )}
            {error && (
                <div role="alert" className="mb-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-center text-sm font-semibold text-red-600">
                    {error}
                </div>
            )}

            {step === 'email' && (
                <form onSubmit={handleRequestCode} className="space-y-6">
                    <div>
                        <label htmlFor="reset-email" className="mb-2 block text-sm font-bold text-neutral-700">Email address</label>
                        <input
                            id="reset-email"
                            type="email"
                            required
                            autoComplete="email"
                            className="field"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="primary-button w-full"
                    >
                        {loading ? 'Sending...' : 'Send verification code'}
                    </button>
                </form>
            )}

            {step === 'otp' && (
                <form onSubmit={handleVerifyCode} className="space-y-6">
                    <div>
                        <label htmlFor="reset-otp" className="mb-2 block text-sm font-bold text-neutral-700">Verification code</label>
                        <input
                            id="reset-otp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            required
                            placeholder="6-digit code"
                            className="field text-center text-lg font-black tracking-[0.3em]"
                            value={otp}
                            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading || otp.length !== 6}
                        className="primary-button w-full"
                    >
                        {loading ? 'Verifying...' : 'Verify code'}
                    </button>
                    <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={loading}
                        className="w-full py-2 text-sm font-bold text-[#69852f] transition hover:text-neutral-950 disabled:opacity-60"
                    >
                        Resend code
                    </button>
                </form>
            )}

            {step === 'password' && (
                <form onSubmit={handleResetPassword} className="space-y-6">
                    <div>
                        <label htmlFor="new-password" className="mb-2 block text-sm font-bold text-neutral-700">New password</label>
                        <div className="relative">
                            <input
                                id="new-password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                className="field pr-12"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                            />
                            <button
                                type="button"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 rounded-r-xl px-4 text-gray-500 transition hover:text-neutral-950"
                            >
                                {showPassword ? <FiEyeOff /> : <FiEye />}
                            </button>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">Use at least 8 characters.</p>
                    </div>
                    <div>
                        <label htmlFor="confirm-password" className="mb-2 block text-sm font-bold text-neutral-700">Confirm new password</label>
                        <div className="relative">
                            <input
                                id="confirm-password"
                                type={showConfirmPassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                className="field pr-12"
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                            />
                            <button
                                type="button"
                                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute inset-y-0 right-0 rounded-r-xl px-4 text-gray-500 transition hover:text-neutral-950"
                            >
                                {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                            </button>
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="primary-button w-full"
                    >
                        {loading ? 'Updating...' : 'Confirm password'}
                    </button>
                </form>
            )}

            {step === 'complete' && (
                <Link
                    to="/login"
                    className="primary-button w-full"
                >
                    Go to sign in
                </Link>
            )}

            {step !== 'complete' && (
                <p className="text-center mt-8 text-gray-600">
                    {step !== 'email' && (
                        <button
                            type="button"
                            onClick={() => {
                                setStep('email');
                                setMessage('');
                                setError('');
                                setOtp('');
                            }}
                            className="mr-3 text-sm font-bold text-[#69852f] transition hover:text-neutral-950"
                        >
                            Use a different email
                        </button>
                    )}
                    <Link to="/login" className="font-bold text-neutral-900 transition hover:text-[#69852f]">Back to sign in</Link>
                </p>
            )}
        </div>
        </div>
    );
};

export default ForgotPassword;
