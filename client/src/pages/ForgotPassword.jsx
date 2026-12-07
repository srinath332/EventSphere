import React, { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiEye, FiEyeOff } from 'react-icons/fi';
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
        <div className="max-w-md mx-auto mt-20 bg-white p-8 rounded-xl shadow-lg border border-gray-100">
            <div className="text-center mb-8">
                <h2 className="text-3xl font-extrabold text-gray-900 mb-2">{title}</h2>
                <p className="text-gray-500">
                    {step === 'email' && 'Enter your email and we’ll send you a verification code.'}
                    {step === 'otp' && `Enter the 6-digit code sent to ${email}. It expires in 5 minutes.`}
                    {step === 'password' && 'Your code is verified. Enter your new password below.'}
                    {step === 'complete' && 'You can now sign in with your new password.'}
                </p>
            </div>

            {message && (
                <div role="status" className="bg-green-50 text-green-700 p-3 rounded-lg mb-6 text-center border border-green-100">
                    {message}
                </div>
            )}
            {error && (
                <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-center border border-red-100">
                    {error}
                </div>
            )}

            {step === 'email' && (
                <form onSubmit={handleRequestCode} className="space-y-6">
                    <div>
                        <label htmlFor="reset-email" className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
                        <input
                            id="reset-email"
                            type="email"
                            required
                            autoComplete="email"
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-700"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black disabled:opacity-60"
                    >
                        {loading ? 'Sending...' : 'Send verification code'}
                    </button>
                </form>
            )}

            {step === 'otp' && (
                <form onSubmit={handleVerifyCode} className="space-y-6">
                    <div>
                        <label htmlFor="reset-otp" className="block text-sm font-semibold text-gray-700 mb-2">Verification code</label>
                        <input
                            id="reset-otp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            required
                            placeholder="6-digit code"
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-700 text-center text-lg font-bold tracking-widest"
                            value={otp}
                            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading || otp.length !== 6}
                        className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black disabled:opacity-60"
                    >
                        {loading ? 'Verifying...' : 'Verify code'}
                    </button>
                    <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={loading}
                        className="w-full text-sm font-semibold text-gray-700 hover:underline disabled:opacity-60"
                    >
                        Resend code
                    </button>
                </form>
            )}

            {step === 'password' && (
                <form onSubmit={handleResetPassword} className="space-y-6">
                    <div>
                        <label htmlFor="new-password" className="block text-sm font-semibold text-gray-700 mb-2">New password</label>
                        <div className="relative">
                            <input
                                id="new-password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                className="w-full px-4 py-3 pr-12 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-700"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                            />
                            <button
                                type="button"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 px-4 text-gray-500"
                            >
                                {showPassword ? <FiEyeOff /> : <FiEye />}
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Use at least 8 characters.</p>
                    </div>
                    <div>
                        <label htmlFor="confirm-password" className="block text-sm font-semibold text-gray-700 mb-2">Confirm new password</label>
                        <div className="relative">
                            <input
                                id="confirm-password"
                                type={showConfirmPassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                className="w-full px-4 py-3 pr-12 rounded-lg border border-gray-300 focus:ring-2 focus:ring-gray-700"
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                            />
                            <button
                                type="button"
                                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute inset-y-0 right-0 px-4 text-gray-500"
                            >
                                {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                            </button>
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black disabled:opacity-60"
                    >
                        {loading ? 'Updating...' : 'Confirm password'}
                    </button>
                </form>
            )}

            {step === 'complete' && (
                <Link
                    to="/login"
                    className="block w-full text-center bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black"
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
                            className="text-sm font-semibold text-gray-700 hover:underline mr-3"
                        >
                            Use a different email
                        </button>
                    )}
                    <Link to="/login" className="text-gray-900 font-bold hover:underline">Back to sign in</Link>
                </p>
            )}
        </div>
    );
};

export default ForgotPassword;
