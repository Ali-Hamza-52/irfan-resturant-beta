import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '@/lib/axios';

// Replicating backend enums for frontend type safety
export enum OrderType {
  DINE_IN = 'dine-in',
  TAKEAWAY = 'takeaway',
}

export enum OrderStatus {
  PLACED = 'placed',
  PREPARING = 'preparing',
  COOKING = 'cooking',
  READY_TO_SERVE = 'ready-to-serve',
  CANCELLED = 'cancelled',
  DONE = 'done',
}

export enum PaymentStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
}

interface User {
  username: string;
}

interface Item {
  item_id: number;
  name: string;
  price: number;
  category_id?: number | null;
  category?: {
    category_id: number;
    name: string;
  } | null;
}

interface OrderItem {
  order_item_id: number;
  order_id: number;
  item_id: number;
  quantity: number;
  price: number;
  item: Item;
}

export interface Order {
  order_id: number;
  order_type: OrderType;
  order_status: OrderStatus;
  total_amount: number;
  payment_status: PaymentStatus;
  user: User;
  placed_by?: string | null;
  table_number?: string | null;
  items: OrderItem[];
  createdAt: string;
}

interface OrdersState {
  orders: Order[];
  total: number;
  page: number;
  perPage: number;
  isLoading: boolean;
  fetchError: string | null;
  isSubmitting: boolean;
  submitError: string | null;
}

const initialState: OrdersState = {
  orders: [],
  total: 0,
  page: 1,
  perPage: 15,
  isLoading: false,
  fetchError: null,
  isSubmitting: false,
  submitError: null,
};

// Async thunk to fetch initial orders
export const fetchOrders = createAsyncThunk(
  'orders/fetchOrders',
  async (
    params: {
      page?: number;
      perPage?: number;
      order_status?: OrderStatus | 'all';
      payment_status?: PaymentStatus | 'all';
      search?: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const {
        order_status,
        payment_status,
        ...rest
      } = params;

      const filteredParams = { ...rest };

      if (order_status && order_status !== 'all') {
        Object.assign(filteredParams, { order_status });
      }
      if (payment_status && payment_status !== 'all') {
        Object.assign(filteredParams, { payment_status });
      }

      const response = await axiosInstance.get('/orders', {
        params: filteredParams,
      });

      return { ...response.data, page: params.page, perPage: params.perPage };
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(
        error.response?.data?.message || 'Failed to fetch orders',
      );
    }
  },
);

// Async thunk to create a new order
export const createOrder = createAsyncThunk(
  'orders/createOrder',
  async (
    orderData: { order_type: OrderType; items: { item_id: number; quantity: number }[]; placed_by?: string; table_number?: string },
    { rejectWithValue },
  ) => {
  try {
    const response = await axiosInstance.post('/orders', orderData);
    // The websocket event will handle adding the order to the state, so we just return the data
    return response.data;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error.response?.data?.message || 'Failed to create order');
  }
  },
);

export const updateOrder = createAsyncThunk(
  'orders/updateOrder',
  async (
    data: {
      orderId: number;
      order_type: OrderType;
      items: { item_id: number; quantity: number }[];
      placed_by?: string;
      table_number?: string;
    },
    { rejectWithValue },
  ) => {
    const { orderId, ...orderData } = data;
    try {
      const response = await axiosInstance.patch(`/orders/${orderId}`, orderData);
      return response.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to update order');
    }
  },
);

export const updateOrderStatus = createAsyncThunk('orders/updateStatus', async (data: { orderId: number; status: OrderStatus }, { rejectWithValue }) => {
  try {
    const response = await axiosInstance.patch(`/orders/${data.orderId}/status`, { order_status: data.status });
    return response.data;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error.response?.data?.message || 'Failed to update order status');
  }
});

export const deleteOrder = createAsyncThunk('orders/deleteOrder', async (orderId: number, { rejectWithValue }) => {
  try {
    await axiosInstance.delete(`/orders/${orderId}`);
    return orderId; // Return the ID on success
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error.response?.data?.message || 'Failed to delete order');
  }
});

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    updateOrAddOrder(state, action: PayloadAction<Order>) {
      const index = state.orders.findIndex(order => order.order_id === action.payload.order_id);
      if (index !== -1) {
        state.orders[index] = action.payload;
      } else {
        state.orders.unshift(action.payload);
      }
    },
    removeOrder(state, action: PayloadAction<number>) {
      state.orders = state.orders.filter(order => order.order_id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.isLoading = true;
        state.fetchError = null;
      })
      .addCase(
        fetchOrders.fulfilled,
        (
          state,
          action: PayloadAction<{
            orders: Order[];
            total: number;
            page?: number;
            perPage?: number;
          }>,
        ) => {
          state.isLoading = false;
          state.orders = action.payload.orders;
          state.total = action.payload.total;
          if (action.payload.page) {
            state.page = action.payload.page;
          }
          if (action.payload.perPage) {
            state.perPage = action.payload.perPage;
          }
        },
      )
      .addCase(fetchOrders.rejected, (state, action) => {
        state.isLoading = false;
        state.fetchError = action.payload as string;
      })
      .addCase(createOrder.pending, (state) => {
        state.isSubmitting = true;
        state.submitError = null;
      })
      .addCase(createOrder.fulfilled, (state) => {
        state.isSubmitting = false;
        state.submitError = null;
        // The websocket listener will add the order, so we don't need to do it here.
        // Or, if you want immediate UI update without waiting for websocket:
        // state.orders.unshift(action.payload);
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.isSubmitting = false;
        state.submitError = action.payload as string;
      })
      .addCase(updateOrder.pending, (state) => {
        state.isSubmitting = true;
        state.submitError = null;
      })
      .addCase(updateOrder.fulfilled, (state, action: PayloadAction<Order>) => {
        state.isSubmitting = false;
        const index = state.orders.findIndex(order => order.order_id === action.payload.order_id);
        if (index !== -1) {
          state.orders[index] = action.payload;
        } else {
          state.orders.unshift(action.payload);
        }
        state.submitError = null;
      })
      .addCase(updateOrder.rejected, (state, action) => {
        state.isSubmitting = false;
        state.submitError = action.payload as string;
      })
      .addCase(updateOrderStatus.pending, (state) => {
        state.submitError = null;
      })
      .addCase(updateOrderStatus.fulfilled, (state, action: PayloadAction<Order>) => {
        const index = state.orders.findIndex(order => order.order_id === action.payload.order_id);
        if (index !== -1) {
          state.orders[index] = action.payload;
        }
        state.submitError = null;
      })
      .addCase(updateOrderStatus.rejected, (state, action) => {
        state.submitError = action.payload as string;
      })
      // Note: We don't need pending/fulfilled/rejected for update/delete
      // because the websocket event will provide the source of truth for the update.
      // The thunk is just for triggering the API call.
      // For delete, we will handle it optimistically or on success.
      .addCase(deleteOrder.fulfilled, (state, action: PayloadAction<number>) => {
        state.orders = state.orders.filter(order => order.order_id !== action.payload);
        state.submitError = null;
      })
      .addCase(deleteOrder.rejected, (state, action) => {
        state.submitError = action.payload as string;
      });
  },
});

export const { updateOrAddOrder, removeOrder } = ordersSlice.actions;
export default ordersSlice.reducer;
