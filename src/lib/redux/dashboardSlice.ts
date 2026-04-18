import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import axiosInstance from '@/lib/axios';

export type DashboardTrendPoint = {
  date: string;
  orders: number;
  revenue: number;
};

export type DashboardItemSummary = {
  itemId: number;
  name: string;
  quantitySold: number;
  orderCount: number;
  revenue: number;
  averagePrice: number;
};

export type DashboardPaymentBreakdown = {
  method: string;
  amount: number;
  count: number;
};

export type DashboardSummary = {
  range: number;
  startDate: string;
  endDate: string;
  generatedAt: string;
  summary: {
    totalRevenue: number;
    totalOrders: number;
    completedOrders: number;
    pendingPayments: number;
    averageOrderValue: number;
  };
  ordersByStatus: Record<string, number>;
  ordersByType: Record<string, number>;
  salesTrend: DashboardTrendPoint[];
  paymentMethods: DashboardPaymentBreakdown[];
  topItems: DashboardItemSummary[];
  itemSummaries: DashboardItemSummary[];
};

interface DashboardState {
  data: DashboardSummary | null;
  isLoading: boolean;
  error: string | null;
  range: number;
}

const initialState: DashboardState = {
  data: null,
  isLoading: false,
  error: null,
  range: 7,
};

export const fetchDashboardSummary = createAsyncThunk<DashboardSummary, number | undefined>(
  'dashboard/fetchSummary',
  async (range) => {
    const response = await axiosInstance.get<DashboardSummary>('/dashboard/summary', {
      params: { range },
    });
    return response.data;
  },
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setRange(state, action: PayloadAction<number>) {
      state.range = action.payload;
    },
    clearDashboard(state) {
      state.data = null;
      state.error = null;
      state.isLoading = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardSummary.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDashboardSummary.fulfilled, (state, action) => {
        state.isLoading = false;
        state.data = action.payload;
        state.error = null;
        if (typeof action.meta.arg === 'number') {
          state.range = action.meta.arg;
        }
      })
      .addCase(fetchDashboardSummary.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message ?? 'Failed to load dashboard data';
      });
  },
});

export const { setRange, clearDashboard } = dashboardSlice.actions;

export default dashboardSlice.reducer;
