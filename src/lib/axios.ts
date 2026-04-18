import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3552',
});

// Interceptor to add the JWT token to every request
axiosInstance.interceptors.request.use(
  (config) => {
    // In a real app, you'd get the token from localStorage or a secure cookie
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

export default axiosInstance;
