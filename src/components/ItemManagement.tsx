'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm, Controller } from 'react-hook-form';
import { AppDispatch, RootState } from '@/lib/redux/store';
import { fetchMenuData, createItem, updateItem, deleteItem } from '@/lib/redux/menuSlice';
import { formatCurrency } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Pencil, Trash2, Plus, Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ItemFormData {
  name: string;
  price: number;
  description?: string;
  category_id: number;
}

const ItemManagement = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { items, categories, isLoading, fetchError, isCreatingItem, isUpdatingItem, isDeletingItem, createItemError, updateItemError } = useSelector((state: RootState) => state.menu);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<(typeof items)[number] | null>(null);
  const [deleteItemId, setDeleteItemId] = useState<number | null>(null);

  const form = useForm<ItemFormData>({
    defaultValues: {
      name: '',
      price: 0,
      description: '',
      category_id: 0,
    },
    mode: 'onChange',
  });

  useEffect(() => {
    if (!items.length || !categories.length) {
      dispatch(fetchMenuData());
    }
  }, [dispatch, items.length, categories.length]);

  useEffect(() => {
    if (editingItem) {
      form.reset({
        name: editingItem.name,
        price: Number(editingItem.price),
        description: editingItem.description || '',
        category_id: editingItem.category_id,
      });
    } else {
      form.reset({
        name: '',
        price: 0,
        description: '',
        category_id: categories.length > 0 ? categories[0].category_id : 0,
      });
    }
  }, [editingItem, categories, form]);

  const categoryLookup = useMemo(() => {
    const lookup = new Map<number, string>();
    categories.forEach((category) => {
      lookup.set(category.category_id, category.name);
    });
    return lookup;
  }, [categories]);

  // Color palette for category badges
  const categoryColors = [
    'bg-blue-100 text-blue-800 border-blue-200',
    'bg-green-100 text-green-800 border-green-200',
    'bg-purple-100 text-purple-800 border-purple-200',
    'bg-orange-100 text-orange-800 border-orange-200',
    'bg-pink-100 text-pink-800 border-pink-200',
    'bg-indigo-100 text-indigo-800 border-indigo-200',
    'bg-teal-100 text-teal-800 border-teal-200',
    'bg-yellow-100 text-yellow-800 border-yellow-200',
    'bg-red-100 text-red-800 border-red-200',
    'bg-cyan-100 text-cyan-800 border-cyan-200',
    'bg-amber-100 text-amber-800 border-amber-200',
    'bg-emerald-100 text-emerald-800 border-emerald-200',
  ];

  const getCategoryColor = (categoryId: number) => {
    // Use category ID to get a consistent color
    const colorIndex = categoryId % categoryColors.length;
    return categoryColors[colorIndex];
  };

  const handleOpenForm = (item?: typeof items[number]) => {
    if (item) {
      setEditingItem(item);
    } else {
      setEditingItem(null);
    }
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingItem(null);
    form.reset();
  };

  const onSubmit = async (data: ItemFormData) => {
    try {
      if (editingItem) {
        await dispatch(updateItem({ id: editingItem.item_id, itemData: data })).unwrap();
      } else {
        await dispatch(createItem(data)).unwrap();
      }
      await dispatch(fetchMenuData());
      handleCloseForm();
    } catch (error) {
      console.error('Failed to save item:', error);
    }
  };

  const handleDelete = async () => {
    if (deleteItemId) {
      try {
        await dispatch(deleteItem(deleteItemId)).unwrap();
        await dispatch(fetchMenuData());
        setDeleteItemId(null);
      } catch (error) {
        console.error('Failed to delete item:', error);
      }
    }
  };

  if (isLoading && items.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (fetchError && items.length === 0) {
    return <p className="text-red-500">Error fetching menu data: {fetchError}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">Menu Items</h2>
          <p className="text-sm text-muted-foreground">Manage your menu items - add, edit, or remove items from your menu.</p>
        </div>
        <Button size="sm" onClick={() => handleOpenForm()}>
          <Plus className="h-4 w-4 mr-2" />
          New Item
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="hidden md:table-cell">Description</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                  No items found. Click &quot;New Item&quot; to add your first menu item.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.item_id}>
                  <TableCell className="font-mono text-sm">{item.item_id}</TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`${getCategoryColor(item.category_id)} border font-medium`}
                    >
                      {categoryLookup.get(item.category_id) ?? 'Uncategorized'}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell max-w-xs truncate text-muted-foreground" title={item.description ?? ''}>
                    {item.description || '—'}
                  </TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(Number(item.price))}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenForm(item);
                        }}
                        className="h-8 w-8 p-0"
                      >
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteItemId(item.item_id);
                        }}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        disabled={isDeletingItem}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create/Edit Item Dialog */}
      <Dialog open={isFormOpen} onOpenChange={(open) => {
        // Don't close modal if there's an error
        if (!open && (createItemError || updateItemError)) {
          return;
        }
        if (!open) {
          handleCloseForm();
        }
      }}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Item' : 'Create New Item'}</DialogTitle>
            <DialogDescription>
              {editingItem ? 'Update the item details below.' : 'Add a new item to your menu.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Item Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Plain Naan" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
                rules={{ required: 'Item name is required' }}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="category_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select
                        value={field.value?.toString()}
                        onValueChange={(value) => field.onChange(Number(value))}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.category_id} value={category.category_id.toString()}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                  rules={{ required: 'Category is required', min: { value: 1, message: 'Please select a category' } }}
                />

                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                  rules={{
                    required: 'Price is required',
                    min: { value: 0.01, message: 'Price must be greater than 0' },
                  }}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="A brief description of the item..."
                        className="resize-none"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={handleCloseForm} disabled={isCreatingItem || isUpdatingItem}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreatingItem || isUpdatingItem}>
                  {(isCreatingItem || isUpdatingItem) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingItem ? 'Update Item' : 'Create Item'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteItemId !== null} onOpenChange={(open) => !open && setDeleteItemId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the item from your menu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingItem}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeletingItem}
            >
              {isDeletingItem && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ItemManagement;
