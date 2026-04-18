import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '@/lib/axios';

export interface DineInTable {
  table_id: number;
  user_id: number;
  table_number: string;
  user?: {
    user_id: number;
    username: string;
    role: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface DineInTablesState {
  tables: DineInTable[];
  isLoading: boolean;
  error: string | null;
  isSubmitting: boolean;
  submitError: string | null;
}

const initialState: DineInTablesState = {
  tables: [],
  isLoading: false,
  error: null,
  isSubmitting: false,
  submitError: null,
};

export const fetchDineInTables = createAsyncThunk(
  'dineInTables/fetchDineInTables',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get('/dine-in-tables');
      return response.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch tables');
    }
  }
);

export const createDineInTable = createAsyncThunk(
  'dineInTables/createDineInTable',
  async (tableData: { user_id: number; table_number: string }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.post('/dine-in-tables', tableData);
      return response.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to create table');
    }
  }
);

export const updateDineInTable = createAsyncThunk(
  'dineInTables/updateDineInTable',
  async (data: { id: number; tableData: { user_id: number; table_number: string } }, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.patch(`/dine-in-tables/${data.id}`, data.tableData);
      return response.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to update table');
    }
  }
);

export const deleteDineInTable = createAsyncThunk(
  'dineInTables/deleteDineInTable',
  async (id: number, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/dine-in-tables/${id}`);
      return id;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(error.response?.data?.message || 'Failed to delete table');
    }
  }
);

const dineInTablesSlice = createSlice({
  name: 'dineInTables',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
      state.submitError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDineInTables.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDineInTables.fulfilled, (state, action: PayloadAction<DineInTable[]>) => {
        state.isLoading = false;
        state.tables = action.payload;
      })
      .addCase(fetchDineInTables.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(createDineInTable.pending, (state) => {
        state.isSubmitting = true;
        state.submitError = null;
      })
      .addCase(createDineInTable.fulfilled, (state, action: PayloadAction<DineInTable>) => {
        state.isSubmitting = false;
        state.tables.push(action.payload);
        state.submitError = null;
      })
      .addCase(createDineInTable.rejected, (state, action) => {
        state.isSubmitting = false;
        state.submitError = action.payload as string;
      })
      .addCase(updateDineInTable.pending, (state) => {
        state.isSubmitting = true;
        state.submitError = null;
      })
      .addCase(updateDineInTable.fulfilled, (state, action: PayloadAction<DineInTable>) => {
        state.isSubmitting = false;
        const index = state.tables.findIndex((table) => table.table_id === action.payload.table_id);
        if (index !== -1) {
          state.tables[index] = action.payload;
        }
        state.submitError = null;
      })
      .addCase(updateDineInTable.rejected, (state, action) => {
        state.isSubmitting = false;
        state.submitError = action.payload as string;
      })
      .addCase(deleteDineInTable.fulfilled, (state, action: PayloadAction<number>) => {
        state.tables = state.tables.filter((table) => table.table_id !== action.payload);
      })
      .addCase(deleteDineInTable.rejected, (state, action) => {
        state.submitError = action.payload as string;
      });
  },
});

export const { clearError } = dineInTablesSlice.actions;
export default dineInTablesSlice.reducer;

