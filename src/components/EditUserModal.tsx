'use client';

import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AppDispatch, RootState } from '@/lib/redux/store';
import { updateUser } from '@/lib/redux/usersSlice';

interface User {
  user_id: number;
  username: string;
  role: 'admin' | 'manager' | 'waiter';
}

interface EditUserModalProps {
  user: User;
}

const EditUserModal = ({ user }: EditUserModalProps) => {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState(user.username);
  const [role, setRole] = useState(user.role);
  // Not handling password changes in this form for simplicity
  const dispatch = useDispatch<AppDispatch>();
  const { isLoading, error } = useSelector((state: RootState) => state.users);

  useEffect(() => {
    // Reset form when modal is reopened with new user data
    setUsername(user.username);
    setRole(user.role);
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userData = { username, role };
    dispatch(updateUser({ id: user.user_id, userData })).then((result) => {
      if (updateUser.fulfilled.match(result)) {
        setOpen(false);
      }
    });
  };

  const handleOpenChange = (newOpen: boolean) => {
    // Don't close modal if there's an error
    if (!newOpen && error) {
      return;
    }
    setOpen(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Edit</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>Update the user&apos;s details.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="username">Username</Label>
            <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="role">Role</Label>
            <Select onValueChange={(value: 'admin' | 'manager' | 'waiter') => setRole(value)} value={role}>
              <SelectTrigger>
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="waiter">Waiter</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditUserModal;
