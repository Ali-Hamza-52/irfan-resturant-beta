'use client';

import { Order, OrderStatus } from '@/lib/redux/ordersSlice';
import { OrderFormModal } from './CreateOrderModal';

interface EditOrderModalProps {
  order: Order;
  disabled?: boolean;
}

const menuItemClasses =
  'relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50';

const EditOrderModal = ({ order, disabled }: EditOrderModalProps) => {
  const isOrderCompletedOrCancelled = order.order_status === OrderStatus.DONE || order.order_status === OrderStatus.CANCELLED;
  const isDisabled = disabled !== undefined ? disabled : isOrderCompletedOrCancelled;

  if (isDisabled) {
    return (
      <div className={menuItemClasses} data-disabled>
        Edit Order
      </div>
    );
  }

  return (
    <OrderFormModal
      mode="edit"
      order={order}
      trigger={<div className={menuItemClasses}>Edit Order</div>}
    />
  );
};

export default EditOrderModal;
