'use client';

import { FormEvent, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/redux/store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axios';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

type ErrorWithMessage = {
  message?: unknown;
};

type ApiError = {
  response?: {
    data?: {
      message?: unknown;
    };
  };
  message?: unknown;
};

const normalizeErrorMessage = (error: unknown): string => {
  if (typeof error === 'string') {
    return error;
  }
  if (Array.isArray(error)) {
    return normalizeErrorMessage(error[0]);
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return normalizeErrorMessage((error as ErrorWithMessage).message);
  }
  return 'Failed to update password.';
};

interface UserProfileCardProps {
  className?: string;
}

const UserProfileCard = ({ className }: UserProfileCardProps) => {
  const { user } = useSelector((state: RootState) => state.auth);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initials = useMemo(() => {
    if (!user?.username) {
      return '';
    }
    return user.username
      .split(' ')
      .map((part) => part.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2);
  }, [user?.username]);

  if (!user) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);

    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setIsSubmitting(true);
    try {
      await axiosInstance.patch('/users/me/password', {
        currentPassword,
        newPassword,
      });
      setStatus({ type: 'success', message: 'Password updated successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: unknown) {
      const apiError = error as ApiError;
      const messageFromServer = apiError.response?.data?.message ?? apiError.message ?? error;
      setStatus({ type: 'error', message: normalizeErrorMessage(messageFromServer) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className={cn('max-w-md', className)}>
      <CardHeader className="flex flex-row items-center gap-4">
        <Avatar className="h-12 w-12">
          <AvatarFallback>{initials || user.username.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <CardTitle className="text-xl">{user.username}</CardTitle>
          <CardDescription className="capitalize">{user.role}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          Update your password without changing your username.
        </p>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="current-password">Current Password</Label>
            <Input
              id="current-password"
              type="password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new-password">New Password</Label>
            <Input
              id="new-password"
              type="password"
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirm-password">Confirm New Password</Label>
            <Input
              id="confirm-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          {status && (
            <p className={`text-sm ${status.type === 'error' ? 'text-red-500' : 'text-green-600'}`}>
              {status.message}
            </p>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default UserProfileCard;
