'use client';

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { AppDispatch, RootState } from '@/lib/redux/store';
import {
  fetchDineInTables,
  createDineInTable,
  updateDineInTable,
  deleteDineInTable,
  DineInTable,
} from '@/lib/redux/dineInTablesSlice';
import { fetchUsers } from '@/lib/redux/usersSlice';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Pencil, Trash2, UtensilsCrossed, Plus, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface TableFormData {
  user_id: number;
  table_number: string;
}

const TableManagement = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { tables, isLoading, error, isSubmitting, submitError } = useSelector(
    (state: RootState) => state.dineInTables
  );
  const { users } = useSelector((state: RootState) => state.users);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<DineInTable | null>(null);
  const [deleteTableId, setDeleteTableId] = useState<number | null>(null);

  const form = useForm<TableFormData>({
    defaultValues: {
      user_id: 0,
      table_number: '',
    },
    mode: 'onChange',
  });

  useEffect(() => {
    dispatch(fetchDineInTables());
    dispatch(fetchUsers());
  }, [dispatch]);

  useEffect(() => {
    if (editingTable) {
      form.reset({
        user_id: editingTable.user_id,
        table_number: editingTable.table_number,
      });
    } else {
      form.reset({
        user_id: 0,
        table_number: '',
      });
    }
  }, [editingTable, form]);

  const waiters = users.filter((user) => user.role === 'waiter');

  const handleOpenForm = (table?: DineInTable) => {
    if (table) {
      setEditingTable(table);
    } else {
      setEditingTable(null);
    }
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingTable(null);
    form.reset({
      user_id: 0,
      table_number: '',
    });
  };

  const onSubmit = async (data: TableFormData) => {
    try {
      if (editingTable) {
        await dispatch(
          updateDineInTable({
            id: editingTable.table_id,
            tableData: data,
          })
        ).unwrap();
      } else {
        await dispatch(createDineInTable(data)).unwrap();
      }
      handleCloseForm();
      dispatch(fetchDineInTables());
    } catch {
      // Error is handled by Redux slice, form stays open
    }
  };

  const handleDelete = async () => {
    if (deleteTableId) {
      await dispatch(deleteDineInTable(deleteTableId)).unwrap();
      setDeleteTableId(null);
      dispatch(fetchDineInTables());
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Loading tables...</span>
      </div>
    );
  }

  if (error) {
    return <p className="text-red-500">Error fetching tables: {error}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => handleOpenForm()} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Table
        </Button>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Table ID</TableHead>
              <TableHead>Table Number</TableHead>
              <TableHead>Assigned Waiter</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tables.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  No tables found. Create your first table to get started.
                </TableCell>
              </TableRow>
            ) : (
              tables.map((table) => {
                const waiter = users.find((u) => u.user_id === table.user_id);
                return (
                  <TableRow key={table.table_id}>
                    <TableCell>{table.table_id}</TableCell>
                    <TableCell className="font-medium">{table.table_number}</TableCell>
                    <TableCell>
                      {waiter ? (
                        <Badge variant="outline">{waiter.username}</Badge>
                      ) : (
                        <span className="text-muted-foreground">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell>{new Date(table.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenForm(table)}
                        className="gap-2"
                      >
                        <Pencil className="w-4 h-4" />
                        Edit
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteTableId(table.table_id)}
                            className="gap-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the table
                              assignment.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setDeleteTableId(null)}>
                              Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete}>Continue</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create/Edit Table Dialog */}
      <Dialog
        open={isFormOpen}
        onOpenChange={(open) => {
          if (!open && !submitError) {
            handleCloseForm();
          }
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5" />
              {editingTable ? 'Edit Table' : 'Create New Table'}
            </DialogTitle>
            <DialogDescription>
              {editingTable
                ? 'Update the table details below.'
                : 'Assign a table number to a waiter.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="user_id"
                rules={{
                  required: 'Please select a waiter',
                  validate: (value) => value > 0 || 'Please select a waiter',
                }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Waiter</FormLabel>
                    <Select
                      value={field.value ? String(field.value) : ''}
                      onValueChange={(value) => field.onChange(Number(value))}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a waiter" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {waiters.length === 0 ? (
                          <SelectItem value="" disabled>
                            No waiters available
                          </SelectItem>
                        ) : (
                          waiters.map((waiter) => (
                            <SelectItem key={waiter.user_id} value={String(waiter.user_id)}>
                              {waiter.username}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="table_number"
                rules={{ required: 'Table number is required' }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Table Number</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Table 1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {submitError && <p className="text-sm text-red-500">{submitError}</p>}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseForm}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {editingTable ? 'Updating...' : 'Creating...'}
                    </>
                  ) : editingTable ? (
                    'Update Table'
                  ) : (
                    'Create Table'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TableManagement;

