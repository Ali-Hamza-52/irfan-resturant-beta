import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '@/lib/axios';

interface Category {
  category_id: number;
  name: string;
}

interface Item {
  item_id: number;
  name: string;
  price: number;
  description: string;
  category_id: number;
}

interface MenuState {
  items: Item[];
  categories: Category[];
  isLoading: boolean;
  fetchError: string | null;
  isCreatingCategory: boolean;
  createCategoryError: string | null;
  isUpdatingCategory: boolean;
  updateCategoryError: string | null;
  isDeletingCategory: boolean;
  deleteCategoryError: string | null;
  isCreatingItem: boolean;
  createItemError: string | null;
  isUpdatingItem: boolean;
  updateItemError: string | null;
  isDeletingItem: boolean;
  deleteItemError: string | null;
}

const initialState: MenuState = {
  items: [],
  categories: [],
  isLoading: false,
  fetchError: null,
  isCreatingCategory: false,
  createCategoryError: null,
  isUpdatingCategory: false,
  updateCategoryError: null,
  isDeletingCategory: false,
  deleteCategoryError: null,
  isCreatingItem: false,
  createItemError: null,
  isUpdatingItem: false,
  updateItemError: null,
  isDeletingItem: false,
  deleteItemError: null,
};

export const fetchMenuData = createAsyncThunk('menu/fetchMenuData', async (_, { rejectWithValue }) => {
  try {
    const [itemsResponse, categoriesResponse] = await Promise.all([
      axiosInstance.get('/items'),
      axiosInstance.get('/categories'),
    ]);
    return { items: itemsResponse.data, categories: categoriesResponse.data };
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error?.response?.data?.message || 'Failed to fetch menu data');
  }
});

export const createCategory = createAsyncThunk('menu/createCategory', async (categoryData: { name: string }, { rejectWithValue }) => {
  try {
    const response = await axiosInstance.post('/categories', categoryData);
    return response.data;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error?.response?.data?.message || 'Failed to create category');
  }
});

export const updateCategory = createAsyncThunk('menu/updateCategory', async ({ id, categoryData }: { id: number; categoryData: { name: string } }, { rejectWithValue }) => {
  try {
    const response = await axiosInstance.patch(`/categories/${id}`, categoryData);
    return response.data;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error?.response?.data?.message || 'Failed to update category');
  }
});

export const deleteCategory = createAsyncThunk('menu/deleteCategory', async (id: number, { rejectWithValue }) => {
  try {
    await axiosInstance.delete(`/categories/${id}`);
    return id;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error?.response?.data?.message || 'Failed to delete category');
  }
});

export const createItem = createAsyncThunk('menu/createItem', async (itemData: { name: string; price: number; description?: string; category_id: number }, { rejectWithValue }) => {
  try {
    const response = await axiosInstance.post('/items', itemData);
    return response.data;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error?.response?.data?.message || 'Failed to create item');
  }
});

export const updateItem = createAsyncThunk('menu/updateItem', async ({ id, itemData }: { id: number; itemData: Partial<{ name: string; price: number; description?: string; category_id: number }> }, { rejectWithValue }) => {
  try {
    const response = await axiosInstance.patch(`/items/${id}`, itemData);
    return response.data;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error?.response?.data?.message || 'Failed to update item');
  }
});

export const deleteItem = createAsyncThunk('menu/deleteItem', async (id: number, { rejectWithValue }) => {
  try {
    await axiosInstance.delete(`/items/${id}`);
    return id;
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(error?.response?.data?.message || 'Failed to delete item');
  }
});

const menuSlice = createSlice({
  name: 'menu',
  initialState,
  reducers: {
    // Reducers for add/update/delete items/categories can be added here
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMenuData.pending, (state) => {
        state.isLoading = true;
        state.fetchError = null;
      })
      .addCase(fetchMenuData.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload.items;
        state.categories = action.payload.categories;
      })
      .addCase(fetchMenuData.rejected, (state, action) => {
        state.isLoading = false;
        state.fetchError = action.payload as string;
      })
      .addCase(createCategory.pending, (state) => {
        state.isCreatingCategory = true;
        state.createCategoryError = null;
      })
      .addCase(createCategory.fulfilled, (state, action: PayloadAction<Category>) => {
        state.isCreatingCategory = false;
        state.categories.push(action.payload);
        state.createCategoryError = null;
      })
      .addCase(createCategory.rejected, (state, action) => {
        state.isCreatingCategory = false;
        state.createCategoryError = action.payload as string;
      })
      .addCase(updateCategory.pending, (state) => {
        state.isUpdatingCategory = true;
        state.updateCategoryError = null;
      })
      .addCase(updateCategory.fulfilled, (state, action: PayloadAction<Category>) => {
        state.isUpdatingCategory = false;
        const index = state.categories.findIndex(cat => cat.category_id === action.payload.category_id);
        if (index !== -1) {
          state.categories[index] = action.payload;
        }
        state.updateCategoryError = null;
      })
      .addCase(updateCategory.rejected, (state, action) => {
        state.isUpdatingCategory = false;
        state.updateCategoryError = action.payload as string;
      })
      .addCase(deleteCategory.pending, (state) => {
        state.isDeletingCategory = true;
        state.deleteCategoryError = null;
      })
      .addCase(deleteCategory.fulfilled, (state, action: PayloadAction<number>) => {
        state.isDeletingCategory = false;
        state.categories = state.categories.filter(cat => cat.category_id !== action.payload);
        state.deleteCategoryError = null;
      })
      .addCase(deleteCategory.rejected, (state, action) => {
        state.isDeletingCategory = false;
        state.deleteCategoryError = action.payload as string;
      })
      .addCase(createItem.pending, (state) => {
        state.isCreatingItem = true;
        state.createItemError = null;
      })
      .addCase(createItem.fulfilled, (state, action: PayloadAction<Item>) => {
        state.isCreatingItem = false;
        state.items.push(action.payload);
        state.createItemError = null;
      })
      .addCase(createItem.rejected, (state, action) => {
        state.isCreatingItem = false;
        state.createItemError = action.payload as string;
      })
      .addCase(updateItem.pending, (state) => {
        state.isUpdatingItem = true;
        state.updateItemError = null;
      })
      .addCase(updateItem.fulfilled, (state, action: PayloadAction<Item>) => {
        state.isUpdatingItem = false;
        const index = state.items.findIndex(item => item.item_id === action.payload.item_id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
        state.updateItemError = null;
      })
      .addCase(updateItem.rejected, (state, action) => {
        state.isUpdatingItem = false;
        state.updateItemError = action.payload as string;
      })
      .addCase(deleteItem.pending, (state) => {
        state.isDeletingItem = true;
        state.deleteItemError = null;
      })
      .addCase(deleteItem.fulfilled, (state, action: PayloadAction<number>) => {
        state.isDeletingItem = false;
        state.items = state.items.filter(item => item.item_id !== action.payload);
        state.deleteItemError = null;
      })
      .addCase(deleteItem.rejected, (state, action) => {
        state.isDeletingItem = false;
        state.deleteItemError = action.payload as string;
      });
  },
});

export default menuSlice.reducer;
