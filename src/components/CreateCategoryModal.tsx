'use client';

import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppDispatch, RootState } from '@/lib/redux/store';
import { createCategory } from '@/lib/redux/menuSlice';

const CreateCategoryModal = () => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const dispatch = useDispatch<AppDispatch>();
  const { isCreatingCategory, createCategoryError } = useSelector((state: RootState) => state.menu);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      return;
    }
    try {
      await dispatch(createCategory({ name: trimmedName })).unwrap();
      setOpen(false);
      setName('');
    } catch (err) {
      // Error state is handled via Redux; no additional action required here.
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    // Don't close modal if there's an error
    if (!newOpen && createCategoryError) {
      return;
    }
    setOpen(newOpen);
    if (!newOpen) {
      setName('');
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogTrigger asChild>
        <Button size="sm">New Category</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create New Category</DialogTitle>
          <DialogDescription>Enter the name for the new category.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Category Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          {createCategoryError && <p className="text-sm text-red-500">{createCategoryError}</p>}
          <Button type="submit" disabled={isCreatingCategory}>
            {isCreatingCategory ? 'Creating...' : 'Create Category'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateCategoryModal;
