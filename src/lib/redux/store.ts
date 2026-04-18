import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import ordersReducer from './ordersSlice';
import usersReducer from './usersSlice';
import menuReducer from './menuSlice';
import paymentsReducer from './paymentsSlice';
import dashboardReducer from './dashboardSlice';
import dineInTablesReducer from './dineInTablesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    orders: ordersReducer,
    users: usersReducer,
    menu: menuReducer,
    payments: paymentsReducer,
    dashboard: dashboardReducer,
    dineInTables: dineInTablesReducer,
  },
});

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
