import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface User {
  user_id: number;
  username: string;
  role: 'admin' | 'manager' | 'waiter';
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  isInitialized: boolean;
}

const initialState: AuthState = {
  user: null,
  token: null,
  isLoading: false,
  error: null,
  isInitialized: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart(state) {
      state.isLoading = true;
      state.error = null;
    },
    loginSuccess(state, action: PayloadAction<{ user: User; token: string }>) {
      state.isLoading = false;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isInitialized = true;
    },
    loginFailure(state, action: PayloadAction<string>) {
      state.isLoading = false;
      state.error = action.payload;
      state.isInitialized = true;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.isLoading = false;
      state.error = null;
      state.isInitialized = true;
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
      }
      // In a real app, you might also want to clear other user data
    },
    hydrateStart(state) {
      state.error = null;
    },
    hydrateSuccess(state, action: PayloadAction<{ user: User; token: string }>) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isInitialized = true;
      state.isLoading = false;
    },
    hydrateFailure(state) {
      state.user = null;
      state.token = null;
      state.isInitialized = true;
      state.isLoading = false;
      state.error = null;
    },
    // You can add reducers for checking initial auth status from token here
  },
});

export const { loginStart, loginSuccess, loginFailure, logout, hydrateStart, hydrateSuccess, hydrateFailure } = authSlice.actions;
export default authSlice.reducer;
