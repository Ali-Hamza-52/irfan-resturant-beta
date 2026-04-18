'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { AppDispatch, RootState } from '@/lib/redux/store';
import { fetchMenuData, updateCategory, deleteCategory } from '@/lib/redux/menuSlice';
import { formatCurrency } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import CreateCategoryModal from './CreateCategoryModal';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Pencil, Trash2, Package, Loader2, FolderTree } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface CategoryFormData {
  name: string;
}

const CategoryManagement = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { categories, items, isLoading, fetchError, isUpdatingCategory, isDeletingCategory, updateCategoryError } = useSelector((state: RootState) => state.menu);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<(typeof categories)[number] | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [deleteCategoryId, setDeleteCategoryId] = useState<number | null>(null);

  const form = useForm<CategoryFormData>({
    defaultValues: {
      name: '',
    },
    mode: 'onChange',
  });

  useEffect(() => {
    if (!categories.length) {
      dispatch(fetchMenuData());
    }
  }, [dispatch, categories.length]);

  useEffect(() => {
    if (selectedCategory && isEditMode) {
      form.reset({
        name: selectedCategory.name,
      });
    }
  }, [selectedCategory, isEditMode, form]);

  const handleRefresh = () => {
    dispatch(fetchMenuData());
  };

  const itemsByCategory = useMemo(() => {
    const map = new Map<number, typeof items>();
    items.forEach((item) => {
      const existing = map.get(item.category_id);
      if (existing) {
        existing.push(item);
      } else {
        map.set(item.category_id, [item]);
      }
    });
    return map;
  }, [items]);

  const categoryStats = useMemo(() => {
    const stats = new Map<number, { count: number; totalRevenue: number; averagePrice: number }>();
    items.forEach((item) => {
      const existing = stats.get(item.category_id);
      const price = Number(item.price);
      if (existing) {
        existing.count += 1;
        existing.totalRevenue += price;
      } else {
        stats.set(item.category_id, { count: 1, totalRevenue: price, averagePrice: price });
      }
    });
    stats.forEach((stat) => {
      stat.averagePrice = stat.count > 0 ? stat.totalRevenue / stat.count : 0;
    });
    return stats;
  }, [items]);

  const filteredCategories = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return categories;
    }
    return categories.filter((category) => {
      if (category.name.toLowerCase().includes(term)) {
        return true;
      }
      const categoryItems = itemsByCategory.get(category.category_id) ?? [];
      return categoryItems.some((item) => item.name.toLowerCase().includes(term));
    });
  }, [categories, itemsByCategory, searchTerm]);

  const handleOpenDetail = (category: typeof categories[number]) => {
    setSelectedCategory(category);
    setIsEditMode(false);
  };

  const handleCloseDetail = () => {
    setSelectedCategory(null);
    setIsEditMode(false);
    form.reset();
  };

  const handleEdit = () => {
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    if (selectedCategory) {
      form.reset({
        name: selectedCategory.name,
      });
    }
  };

  const onSubmit = async (data: CategoryFormData) => {
    if (!selectedCategory) return;
    try {
      await dispatch(updateCategory({ id: selectedCategory.category_id, categoryData: data })).unwrap();
      await dispatch(fetchMenuData());
      setIsEditMode(false);
    } catch (error) {
      console.error('Failed to update category:', error);
    }
  };

  const handleDelete = async () => {
    if (deleteCategoryId) {
      try {
        await dispatch(deleteCategory(deleteCategoryId)).unwrap();
        await dispatch(fetchMenuData());
        setDeleteCategoryId(null);
        if (selectedCategory?.category_id === deleteCategoryId) {
          handleCloseDetail();
        }
      } catch (error) {
        console.error('Failed to delete category:', error);
      }
    }
  };

  const categoryItems = selectedCategory ? itemsByCategory.get(selectedCategory.category_id) ?? [] : [];
  const stats = selectedCategory ? categoryStats.get(selectedCategory.category_id) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">Categories</h2>
          <p className="text-sm text-muted-foreground">Organise menu items by naan type, fillings, or combos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search categories or items"
            className="w-full max-w-xs"
          />
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading}>
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <CreateCategoryModal />
        </div>
      </div>

      {fetchError && <p className="text-sm text-red-500">{fetchError}</p>}

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Items</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCategories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">
                  {categories.length === 0
                    ? 'No categories found yet. Create your first category to start grouping items.'
                    : 'No categories match your search.'}
                </TableCell>
              </TableRow>
            ) : (
              filteredCategories.map((category) => {
                const itemCount = itemsByCategory.get(category.category_id)?.length ?? 0;
                return (
                  <TableRow key={category.category_id}>
                    <TableCell className="font-mono text-sm">{category.category_id}</TableCell>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="font-normal">
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDetail(category);
                          }}
                          className="h-8 w-8 p-0"
                        >
                          <FolderTree className="h-4 w-4" />
                          <span className="sr-only">View Details</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDetail(category);
                            setIsEditMode(true);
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
                            setDeleteCategoryId(category.category_id);
                          }}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          disabled={isDeletingCategory}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Category Detail/Edit Dialog */}
      <Dialog open={selectedCategory != null} onOpenChange={(open) => {
        // Don't close modal if there's an error during update
        if (!open && updateCategoryError) {
          return;
        }
        if (!open) {
          handleCloseDetail();
        }
      }}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          {selectedCategory && (
            <>
              {!isEditMode ? (
                <>
                  <DialogHeader>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary">
                        <FolderTree className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <DialogTitle className="text-2xl">{selectedCategory.name}</DialogTitle>
                        <DialogDescription>Category overview and item details</DialogDescription>
                      </div>
                    </div>
                  </DialogHeader>

                  <div className="space-y-6 py-4">
                    {/* Statistics Cards */}
                    {stats && (
                      <div className="grid grid-cols-3 gap-4">
                        <div className="rounded-lg border bg-card p-4">
                          <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Items</p>
                          <p className="text-2xl font-bold">{stats.count}</p>
                        </div>
                        <div className="rounded-lg border bg-card p-4">
                          <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Total Value</p>
                          <p className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</p>
                        </div>
                        <div className="rounded-lg border bg-card p-4">
                          <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Avg Price</p>
                          <p className="text-2xl font-bold">{formatCurrency(stats.averagePrice)}</p>
                        </div>
                      </div>
                    )}

                    <Separator />

                    {/* Category Info */}
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Category ID</p>
                        <p className="text-sm font-mono">{selectedCategory.category_id}</p>
                      </div>
                    </div>

                    <Separator />

                    {/* Items List */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">Menu Items ({categoryItems.length})</p>
                      </div>
                      {categoryItems.length === 0 ? (
                        <div className="rounded-lg border border-dashed p-8 text-center">
                          <Package className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground">No items in this category yet</p>
                        </div>
                      ) : (
                        <div className="grid gap-2">
                          {categoryItems.map((item) => (
                            <div
                              key={item.item_id}
                              className="flex items-center justify-between rounded-lg border bg-card p-3 hover:bg-accent/50 transition-colors"
                            >
                              <div className="flex-1">
                                <p className="font-medium text-sm">{item.name}</p>
                                {item.description && (
                                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{item.description}</p>
                                )}
                              </div>
                              <div className="ml-4 text-right">
                                <p className="font-semibold text-sm">{formatCurrency(Number(item.price))}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={handleCloseDetail}>
                      Close
                    </Button>
                    <Button onClick={handleEdit}>
                      <Pencil className="h-4 w-4 mr-2" />
                      Edit Category
                    </Button>
                  </DialogFooter>
                </>
              ) : (
                  <>
                    <DialogHeader>
                      <DialogTitle>Edit Category</DialogTitle>
                      <DialogDescription>Update the category name below.</DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Category Name</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g., Naan Breads" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                          rules={{ required: 'Category name is required' }}
                        />

                        <DialogFooter>
                          <Button type="button" variant="outline" onClick={handleCancelEdit} disabled={isUpdatingCategory}>
                            Cancel
                          </Button>
                          <Button type="submit" disabled={isUpdatingCategory}>
                            {isUpdatingCategory && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Update Category
                          </Button>
                        </DialogFooter>
                      </form>
                    </Form>
                  </>
                )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteCategoryId !== null} onOpenChange={(open) => !open && setDeleteCategoryId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the category. Items in this category will not be deleted, but they will need to be reassigned to another category.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingCategory}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeletingCategory}
            >
              {isDeletingCategory && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CategoryManagement;
