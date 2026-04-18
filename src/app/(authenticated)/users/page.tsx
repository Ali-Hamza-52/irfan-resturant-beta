'use client';

import withAuth from '@/components/withAuth';
import UserManagement from '@/components/UserManagement';
import { Users } from 'lucide-react';

const UsersPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Manage Users</h1>
          <p className="text-muted-foreground">Add, edit, and manage staff members</p>
        </div>
      </div>
      <UserManagement />
    </div>
  );
};

export default withAuth(UsersPage);

