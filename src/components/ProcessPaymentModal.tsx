'use client';

import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AppDispatch, RootState } from '@/lib/redux/store';
import { processPayment, PaymentMethod } from '@/lib/redux/paymentsSlice';
import { Order } from '@/lib/redux/ordersSlice';
import { formatCurrency } from '@/lib/utils';

interface ProcessPaymentModalProps {
  order: Order;
}

const ProcessPaymentModal = ({ order }: ProcessPaymentModalProps) => {
  const [open, setOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const dispatch = useDispatch<AppDispatch>();
  const { isLoading, error } = useSelector((state: RootState) => state.payments);
  const amount = useMemo(() => Number(order.total_amount), [order.total_amount]);
  const subtotal = useMemo(() => {
    return order.items.reduce((total, line) => total + line.price * line.quantity, 0);
  }, [order.items]);
  const totalItems = useMemo(() => {
    return order.items.reduce((total, line) => total + line.quantity, 0);
  }, [order.items]);
  const adjustments = useMemo(() => amount - subtotal, [amount, subtotal]);
  const hasAdjustments = Math.abs(adjustments) > 0.009;
  const formattedAmount = useMemo(() => formatCurrency(amount), [amount]);
  const formattedSubtotal = useMemo(() => formatCurrency(subtotal), [subtotal]);
  const formattedAdjustments = useMemo(() => formatCurrency(adjustments), [adjustments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const paymentData = {
      order_id: order.order_id,
      payment_method: paymentMethod,
      amount_paid: amount,
    };
    dispatch(processPayment(paymentData)).then((result) => {
      if (processPayment.fulfilled.match(result)) {
        setOpen(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <div className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50">
          Process Payment
        </div>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Process Payment for Order #{order.order_id}</DialogTitle>
          <DialogDescription>
            Review the order details and select how the customer is paying. Total due: {formattedAmount}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide">
              <span>Order overview</span>
              <span>{totalItems} item{totalItems === 1 ? '' : 's'}</span>
            </div>
            <div className="mt-2 space-y-1 text-[13px] text-foreground">
              {order.items.map((line, index) => (
                <div key={`${line.item.name}-${index}`} className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="font-medium leading-tight">{line.item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(line.price)} × {line.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatCurrency(line.price * line.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-1 border-t pt-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formattedSubtotal}</span>
              </div>
              {hasAdjustments && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Adjustments</span>
                  <span className="font-medium">{formattedAdjustments}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>Total due</span>
                <span>{formattedAmount}</span>
              </div>
            </div>
          </div>
          <div className="grid gap-2">
            <Select onValueChange={(value) => setPaymentMethod(value as PaymentMethod)} defaultValue={paymentMethod}>
              <SelectTrigger>
                <SelectValue placeholder="Select payment method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={PaymentMethod.CASH}>Cash</SelectItem>
                <SelectItem value={PaymentMethod.CARD}>Card</SelectItem>
                <SelectItem value={PaymentMethod.ONLINE}>Online</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Processing...' : 'Confirm Payment'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ProcessPaymentModal;
