'use client';

import withAuth from '@/components/withAuth';
import CategoryManagement from '@/components/CategoryManagement';
import { FolderTree } from 'lucide-react';

const CategoriesPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
          <FolderTree className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Manage Categories</h1>
          <p className="text-muted-foreground">Organize menu items into categories</p>
        </div>
      </div>
      <CategoryManagement />
    </div>
  );
};

export default withAuth(CategoriesPage);

