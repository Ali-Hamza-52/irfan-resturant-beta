'use client'; // This is a client-side component

import { useEffect } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import axiosInstance from '@/lib/axios';
import { store, AppDispatch, RootState } from './store';
import { hydrateFailure, hydrateStart, hydrateSuccess } from './authSlice';

function AuthInitializer() {
  const dispatch = useDispatch<AppDispatch>();
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);

  useEffect(() => {
    if (isInitialized) {
      return;
    }

    const initialize = async () => {
      dispatch(hydrateStart());

      if (typeof window === 'undefined') {
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        dispatch(hydrateFailure());
        return;
      }

      try {
        const response = await axiosInstance.get('/auth/profile');
        dispatch(hydrateSuccess({ user: response.data, token }));
      } catch {
        localStorage.removeItem('token');
        dispatch(hydrateFailure());
      }
    };

    void initialize();
  }, [dispatch, isInitialized]);

  return null;
}

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <AuthInitializer />
      {children}
    </Provider>
  );
}
