import React, { createContext, useState, useEffect } from 'react';
import api from '../utils/axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const restoreSession = async () => {
            const token = localStorage.getItem('token');
            if (!token) {
                localStorage.removeItem('userInfo');
                setLoading(false);
                return;
            }

            try {
                const { data } = await api.get('/auth/me');
                if (!isMounted) return;
                setUser(data);
                localStorage.setItem('userInfo', JSON.stringify(data));
            } catch (error) {
                if (!isMounted) return;

                if (error.response?.status === 401) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('userInfo');
                    setUser(null);
                } else {
                    console.error('Unable to verify saved login session:', error);
                    const userInfo = localStorage.getItem('userInfo');
                    if (userInfo) {
                        try {
                            setUser(JSON.parse(userInfo));
                        } catch (parseError) {
                            console.error('Unable to read saved user information:', parseError);
                            localStorage.removeItem('userInfo');
                        }
                    }
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        restoreSession();
        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        let isMounted = true;
        let sessionChangeId = 0;

        const syncSession = async (token) => {
            const changeId = ++sessionChangeId;
            if (!token) {
                setUser(null);
                localStorage.removeItem('userInfo');
                return;
            }

            try {
                const { data } = await api.get('/auth/me');
                if (!isMounted || changeId !== sessionChangeId || localStorage.getItem('token') !== token) return;
                setUser(data);
                localStorage.setItem('userInfo', JSON.stringify(data));
            } catch (error) {
                if (!isMounted || changeId !== sessionChangeId || localStorage.getItem('token') !== token) return;
                if (error.response?.status === 401) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('userInfo');
                    setUser(null);
                } else {
                    console.error('Unable to sync login session between tabs:', error);
                }
            }
        };

        const handleStorageChange = (event) => {
            if (event.key === 'token' || event.key === null) {
                syncSession(event.key === null ? null : event.newValue);
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => {
            isMounted = false;
            sessionChangeId += 1;
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    const login = async (email, password) => {
        try {
            const { data } = await api.post('/auth/login', { email, password });
            setUser(data);
            localStorage.setItem('userInfo', JSON.stringify(data));
            localStorage.setItem('token', data.token);
            return data;
        } catch (error) {
            if (error.response?.data?.needsVerification) throw error.response.data;
            throw error.response?.data?.message || 'Login failed';
        }
    };

    const register = async (name, email, password) => {
        try {
            const { data } = await api.post('/auth/register', { name, email, password });
            return data; // Returns { message, email }
        } catch (error) {
            throw error.response?.data?.message || 'Registration failed';
        }
    };

    const verifyOTP = async (email, otp) => {
        try {
            const { data } = await api.post('/auth/verify-otp', { email, otp });
            setUser(data);
            localStorage.setItem('userInfo', JSON.stringify(data));
            localStorage.setItem('token', data.token);
            return data;
        } catch (error) {
            throw error.response?.data?.message || 'OTP verification failed';
        }
    };

    const requestPasswordReset = async (email) => {
        try {
            const { data } = await api.post('/auth/forgot-password', { email });
            return data;
        } catch (error) {
            throw error.response?.data?.message || 'Unable to request a password reset';
        }
    };

    const verifyPasswordResetOTP = async (email, otp) => {
        try {
            const { data } = await api.post('/auth/verify-password-reset-otp', { email, otp });
            return data;
        } catch (error) {
            throw error.response?.data?.message || 'Unable to verify the reset code';
        }
    };

    const resetPassword = async (email, password) => {
        try {
            const { data } = await api.post('/auth/reset-password', { email, password });
            return data;
        } catch (error) {
            throw error.response?.data?.message || 'Unable to reset your password';
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('userInfo');
        localStorage.removeItem('token');
    };

    return (
        <AuthContext.Provider value={{ user, login, register, verifyOTP, requestPasswordReset, verifyPasswordResetOTP, resetPassword, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};