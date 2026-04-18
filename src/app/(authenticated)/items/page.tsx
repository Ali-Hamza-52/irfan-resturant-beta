'use client';

import withAuth from '@/components/withAuth';
import ItemManagement from '@/components/ItemManagement';
import { Package } from 'lucide-react';

const ItemsPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
          <Package className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Manage Items</h1>
          <p className="text-muted-foreground">Add, edit, and manage menu items</p>
        </div>
      </div>
      <ItemManagement />
    </div>
  );
};

export default withAuth(ItemsPage);

