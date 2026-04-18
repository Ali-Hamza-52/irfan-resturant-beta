'use client';

import { Order } from '@/lib/redux/ordersSlice';
import { formatCurrency } from '@/lib/utils';

interface ReceiptProps {
  order: Order;
  customerName?: string;
}

const Receipt = ({ order, customerName }: ReceiptProps) => {
  const orderDate = new Date(order.createdAt);
  const subtotal = order.items.reduce((total, line) => total + line.price * line.quantity, 0);
  const totalItems = order.items.reduce((count, line) => count + line.quantity, 0);
  const adjustments = Number(order.total_amount) - subtotal;
  const hasAdjustments = Math.abs(adjustments) > 0.009;
  const printedCustomerName = customerName?.trim();
  const placedBy = order.placed_by?.trim();
  const staffName = order.user?.username;
  const displayCustomer = printedCustomerName || placedBy || '';
  const showPlacedBy = placedBy && placedBy !== printedCustomerName;

  return (
    <div className="w-[320px] p-6 text-sm text-gray-900">
      <header className="mb-4 text-center">
        <h1 className="text-lg font-semibold">Naan Shop</h1>
        <p className="text-xs text-gray-500">Authentic breakfast naans &amp; delights</p>
        <p className="mt-2 text-xs text-gray-500">{orderDate.toLocaleString()}</p>
        <p className="text-xs">Order #{order.order_id}</p>
      </header>

      <section className="mb-4 space-y-1">
        <p>
          <span className="font-medium">Customer:</span> {displayCustomer || '—'}
        </p>
        {showPlacedBy && (
          <p>
            <span className="font-medium">Placed by:</span> {placedBy}
          </p>
        )}
        <p>
          <span className="font-medium">Staff:</span> {staffName}
        </p>
        <p><span className="font-medium">Order type:</span> {order.order_type.replace('-', ' ')}</p>
        <p>
          <span className="font-medium">Status:</span> {order.order_status.replace(/-/g, ' ')} / {order.payment_status}
        </p>
      </section>

      <section className="mb-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-300">
              <th className="py-1 font-medium">Item</th>
              <th className="py-1 text-center font-medium">Qty</th>
              <th className="py-1 text-right font-medium">Rate</th>
              <th className="py-1 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((line, index) => (
              <tr key={`${line.item.name}-${index}`}>
                <td className="py-1 pr-2">{line.item.name}</td>
                <td className="py-1 text-center">{line.quantity}</td>
                <td className="py-1 text-right">{formatCurrency(line.price)}</td>
                <td className="py-1 text-right">{formatCurrency(line.price * line.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="font-medium">Total items</span>
          <span>{totalItems}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-medium">Subtotal</span>
          <span>{formatCurrency(subtotal)}</span>
        </div>
        {hasAdjustments && (
          <div className="flex justify-between">
            <span className="font-medium">Adjustments</span>
            <span>{formatCurrency(adjustments)}</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-semibold">
          <span>Grand total</span>
          <span>{formatCurrency(Number(order.total_amount))}</span>
        </div>
      </section>

      <footer className="mt-4 text-center text-xs text-gray-500">
        <p>Thank you for dining with us!</p>
        <p>Come back for more freshly baked naan.</p>
      </footer>
    </div>
  );
};

export default Receipt;
