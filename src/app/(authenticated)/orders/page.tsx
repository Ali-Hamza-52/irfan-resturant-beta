'use client';

import withAuth from '@/components/withAuth';
import OrderDashboard from '@/components/OrderDashboard';
import { OrderFormModal } from '@/components/CreateOrderModal';
import { ShoppingCart, Plus } from 'lucide-react';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/redux/store';
import { Button } from '@/components/ui/button';

const OrdersPage = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const canCreateOrder = user && ['admin', 'manager', 'waiter'].includes(user.role);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Live Orders</h1>
            <p className="text-muted-foreground">Manage and track all orders in real-time</p>
          </div>
        </div>
        {canCreateOrder && (
          <OrderFormModal 
            mode="create" 
            trigger={
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                New Order
              </Button>
            } 
          />
        )}
      </div>
      <OrderDashboard />
    </div>
  );
};

export default withAuth(OrdersPage);

