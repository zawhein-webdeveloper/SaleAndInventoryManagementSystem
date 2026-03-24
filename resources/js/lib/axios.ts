import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
    withCredentials: true,
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('auth_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    },
);

api.interceptors.response.use(
    (response) => {
        if (import.meta.env.PROD) {
            const sanitizedResponse = { ...response };
            if (sanitizedResponse.data?.data?.password) {
                delete sanitizedResponse.data.data.password;
            }
            return response;
        }
        return response;
    },
    (error) => {
        if (error.response?.status === 401) {
            const isLoginPage = window.location.pathname === '/login';
            const isPublicEndpoint = error.config?.url?.includes('/settings') && error.config?.method === 'get';

            if (!isLoginPage && !isPublicEndpoint) {
                localStorage.removeItem('auth_token');
                window.location.href = '/login';
            }
        }

        if (import.meta.env.PROD && error.response?.data) {
            const sanitizedError = { ...error };
            if (sanitizedError.response?.data) {
                delete sanitizedError.response.data.trace;
                delete sanitizedError.response.data.file;
                delete sanitizedError.response.data.line;
                delete sanitizedError.response.data.error;
            }
            return Promise.reject(sanitizedError);
        }

        return Promise.reject(error);
    },
);

export default api;
