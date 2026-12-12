import axios from 'axios';

const apiBaseUrl = import.meta.env.DEV
    ? '/api'
    : (import.meta.env.VITE_API_URL || '/api');

const api = axios.create({
    baseURL: apiBaseUrl,
});

export const getEventImageUrl = (image) => {
    if (!image?.startsWith('/uploads/')) return image;
    return `${new URL(apiBaseUrl, window.location.origin).origin}${image}`;
};

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;