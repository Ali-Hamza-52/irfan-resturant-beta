import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '@/lib/axios';

export enum PaymentMethod {
  CASH = 'cash',
  CARD = 'card',
  ONLINE = 'online',
}

interface PaymentsState {
  isLoading: boolean;
  error: string | null;
}

const initialState: PaymentsState = {
  isLoading: false,
  error: null,
};

export const processPayment = createAsyncThunk('payments/processPayment', async (paymentData: { order_id: number; payment_method: PaymentMethod; amount_paid: number }, { rejectWithValue }) => {
  try {
    const response = await axiosInstance.post('/payments', paymentData);
    // The order update will come through the websocket, so we just need to know if it succeeded.
    return response.data;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error.response?.data?.message || 'Failed to process payment');
  }
});

const paymentsSlice = createSlice({
  name: 'payments',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(processPayment.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(processPayment.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(processPayment.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export default paymentsSlice.reducer;
