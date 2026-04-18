'use client';

import withAuth from '@/components/withAuth';
import TableManagement from '@/components/TableManagement';
import { UtensilsCrossed } from 'lucide-react';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/redux/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const TablesPage = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const router = useRouter();

  useEffect(() => {
    // Only allow admin and manager to access this page
    if (user && user.role !== 'admin' && user.role !== 'manager') {
      router.push('/orders');
    }
  }, [user, router]);

  if (user && user.role !== 'admin' && user.role !== 'manager') {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
          <UtensilsCrossed className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Manage Tables</h1>
          <p className="text-muted-foreground">Assign and manage dine-in tables for waiters</p>
        </div>
      </div>
      <TableManagement />
    </div>
  );
};

export default withAuth(TablesPage);

