'use client';

import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/redux/store';
import {
  fetchOrders,
  updateOrAddOrder,
  updateOrderStatus,
  deleteOrder,
  OrderStatus,
  Order,
  PaymentStatus,
} from '@/lib/redux/ordersSlice';
import { formatCurrency } from '@/lib/utils';
import { fetchMenuData } from '@/lib/redux/menuSlice';
import { io } from 'socket.io-client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MoreHorizontal, Printer } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import ProcessPaymentModal from './ProcessPaymentModal';
import Receipt from './Receipt';
import EditOrderModal from './EditOrderModal';

const PER_PAGE_OPTIONS = [15, 30, 50, 100, 500];

const OrderDashboard = () => {
  const dispatch = useDispatch<AppDispatch>();
  const receiptRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>(
    'all',
  );
  const [printDialogOrderId, setPrintDialogOrderId] = useState<number | null>(
    null,
  );
  const [customerNameInput, setCustomerNameInput] = useState('');
  const [currentPrint, setCurrentPrint] = useState<{
    orderId: number | null;
    customerName: string;
  }>({
    orderId: null,
    customerName: '',
  });
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const {
    orders,
    isLoading,
    fetchError,
    submitError,
    total,
    page,
    perPage,
  } = useSelector((state: RootState) => state.orders);
  const { user } = useSelector((state: RootState) => state.auth);
  const { categories } = useSelector((state: RootState) => state.menu);
  const [search, setSearch] = useState('');

  useEffect(() => {
    dispatch(fetchMenuData());
    dispatch(
      fetchOrders({
        page,
        perPage,
        order_status: statusFilter,
        payment_status: paymentFilter,
        search,
      }),
    );
    const socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000');
    socket.on('connect', () => console.log('Connected to WebSocket server'));
    socket.on('orderUpdate', (order) => dispatch(updateOrAddOrder(order)));
    return () => {
      socket.disconnect();
    };
  }, [dispatch, page, perPage, statusFilter, paymentFilter, search]);

  const handleUpdateStatus = (orderId: number, status: OrderStatus) => {
    dispatch(updateOrderStatus({ orderId, status }));
  };

  const handleDeleteOrder = (orderId: number) => {
    if (window.confirm('Are you sure you want to delete this order?')) {
      dispatch(deleteOrder(orderId));
    }
  };

  const role = user?.role;
  const canUpdateStatus = role === 'admin' || role === 'manager';
  const canProcessPayment = role === 'admin' || role === 'manager';
  const canDelete = role === 'admin';
  const canEditOrder = role === 'admin' || role === 'manager' || role === 'waiter';

  const printContentRef = useRef<HTMLDivElement | null>(null);

  const triggerPrint = useReactToPrint({
    contentRef: printContentRef,
    documentTitle:
      currentPrint.orderId != null ? `order-${currentPrint.orderId}` : 'order-receipt',
    onAfterPrint: () => {
      setCurrentPrint({ orderId: null, customerName: '' });
      printContentRef.current = null;
    },
  });

  useEffect(() => {
    const orderId = currentPrint.orderId;
    if (orderId == null) {
      return;
    }

    let animationFrame: number | null = null;
    let attempts = 0;
    const maxAttempts = 5;

    const printWhenReady = () => {
      const receiptElement = receiptRefs.current[orderId];
      if (receiptElement) {
        printContentRef.current = receiptElement;
        // Small delay to ensure ref is set
        setTimeout(() => {
          if (printContentRef.current) {
            triggerPrint();
          }
        }, 10);
        animationFrame = null;
        return;
      }

      attempts += 1;
      if (attempts >= maxAttempts) {
        console.error(`Unable to find printable receipt for order ${orderId}.`);
        setCurrentPrint({ orderId: null, customerName: '' });
        printContentRef.current = null;
        animationFrame = null;
        return;
      }

      animationFrame = requestAnimationFrame(printWhenReady);
    };

    animationFrame = requestAnimationFrame(printWhenReady);

    return () => {
      if (animationFrame != null) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [currentPrint, triggerPrint]);

  const handlePrintRequest = (orderId: number) => {
    setPrintDialogOrderId(orderId);
    setCustomerNameInput('');
  };

  const handleConfirmPrint = () => {
    if (printDialogOrderId == null) {
      return;
    }
    const trimmedName = customerNameInput.trim();
    setCurrentPrint({ orderId: printDialogOrderId, customerName: trimmedName });
    setPrintDialogOrderId(null);
    setCustomerNameInput('');
  };

  const statusVariant = (status: string) => {
    if (status === OrderStatus.DONE) return 'default' as const;
    if (status === OrderStatus.CANCELLED) return 'destructive' as const;
    return 'secondary' as const;
  };

  const paymentVariant = (paymentStatus: PaymentStatus) => {
    return paymentStatus === PaymentStatus.COMPLETED ?
      ('default' as const) :
      ('secondary' as const);
  };

  const handlePageChange = (newPage: number) => {
    dispatch(fetchOrders({ page: newPage, perPage, order_status: statusFilter, payment_status: paymentFilter, search }));
  };

  const handlePerPageChange = (newPerPage: number) => {
    dispatch(fetchOrders({ page: 1, perPage: newPerPage, order_status: statusFilter, payment_status: paymentFilter, search }));
  };

  const totalPages = Math.ceil(total / perPage);

  if (isLoading) return <p>Loading orders...</p>;
  if (fetchError) return <p className="text-red-500">Error fetching orders: {fetchError}</p>;

  return (
    <div className="border rounded-lg">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 pt-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-1">
            <Label className="text-xs font-semibold uppercase text-muted-foreground">
              Status
            </Label>
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as 'all' | OrderStatus)}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {Object.values(OrderStatus).map((status) => (
                  <SelectItem key={status} value={status} className="capitalize">
                    {status.replace(/-/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold uppercase text-muted-foreground">
              Payment
            </Label>
            <Select
              value={paymentFilter}
              onValueChange={(value) => setPaymentFilter(value as 'all' | PaymentStatus)}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All payments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payments</SelectItem>
                <SelectItem value={PaymentStatus.PENDING}>Pending</SelectItem>
                <SelectItem value={PaymentStatus.COMPLETED}>Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Showing {orders.length} of {total} orders
        </p>
      </div>

      {submitError && (
        <p className="px-4 pt-2 text-sm text-red-500">{submitError}</p>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Placed By</TableHead>
            <TableHead>Time</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={8}
                className="text-center text-sm text-muted-foreground"
              >
                No orders yet. Incoming orders will appear here in real time.
              </TableCell>
            </TableRow>
          ) : (
            orders.map((order: Order) => {
              const placedBy = order.placed_by?.trim();
              const staffName = order.user?.username;
              const isOrderCompletedOrCancelled = order.order_status === OrderStatus.DONE || order.order_status === OrderStatus.CANCELLED;
              const canEditThisOrder = canEditOrder && !isOrderCompletedOrCancelled;
              const canDeleteThisOrder = canDelete && !isOrderCompletedOrCancelled;

              return (
                <TableRow
                  key={order.order_id}
                  className="cursor-pointer transition-colors hover:bg-muted/60 focus:bg-muted/60"
                  onClick={() => setSelectedOrder(order)}
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedOrder(order);
                    }
                  }}
                >
                  <TableCell className="font-medium">#{order.order_id}</TableCell>
                  <TableCell className="capitalize">
                    {order.order_type.replace('-', ' ')}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(order.order_status)}>
                      {order.order_status.replace(/-/g, ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={paymentVariant(order.payment_status)}>
                      {order.payment_status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {formatCurrency(Number(order.total_amount))}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="capitalize">{placedBy || staffName}</span>
                      {placedBy && (
                        <span className="text-xs text-muted-foreground">
                          Staff: {staffName}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(order.createdAt).toLocaleTimeString()}
                  </TableCell>
                  <TableCell
                    className="text-right"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        {canEditOrder && (
                          <>
                            <EditOrderModal order={order} disabled={isOrderCompletedOrCancelled} />
                            {(canUpdateStatus ||
                              canProcessPayment ||
                              order.payment_status === PaymentStatus.COMPLETED ||
                              canDeleteThisOrder) && <DropdownMenuSeparator />}
                          </>
                        )}
                        {canUpdateStatus &&
                          Object.values(OrderStatus).map((status) => (
                            <DropdownMenuItem
                              key={status}
                              onClick={() =>
                                handleUpdateStatus(order.order_id, status)}
                              disabled={order.order_status === status}
                              className="capitalize"
                            >
                              Mark as {status.replace(/-/g, ' ')}
                            </DropdownMenuItem>
                          ))}
                        {canUpdateStatus &&
                          (canProcessPayment ||
                            order.payment_status === PaymentStatus.COMPLETED ||
                            canDeleteThisOrder) && <DropdownMenuSeparator />}
                        {canProcessPayment &&
                          order.payment_status !== PaymentStatus.COMPLETED && (
                          <ProcessPaymentModal order={order} />
                        )}
                        {order.payment_status === PaymentStatus.COMPLETED && (
                          <DropdownMenuItem
                            onClick={() => handlePrintRequest(order.order_id)}
                          >
                            <Printer className="mr-2 h-4 w-4" />
                            Print Receipt
                          </DropdownMenuItem>
                        )}
                        {((order.payment_status === PaymentStatus.COMPLETED || canProcessPayment) &&
                          canDeleteThisOrder) && <DropdownMenuSeparator />}
                        {canDeleteThisOrder && (
                          <DropdownMenuItem
                            className="text-red-500"
                            onClick={() => handleDeleteOrder(order.order_id)}
                          >
                            Delete Order
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <div className="hidden">
                      <div
                        ref={(element) => {
                          receiptRefs.current[order.order_id] = element;
                        }}
                      >
                        <Receipt
                          order={order}
                          customerName={
                            currentPrint.orderId === order.order_id ?
                              currentPrint.customerName :
                              undefined
                          }
                        />
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
        <div className="flex items-center gap-2">
          <Label
            htmlFor="per-page"
            className="text-xs font-semibold uppercase text-muted-foreground"
          >
            Per Page
          </Label>
          <Select
            value={String(perPage)}
            onValueChange={(value) => handlePerPageChange(Number(value))}
          >
            <SelectTrigger id="per-page" className="w-[80px]">
              <SelectValue placeholder={perPage} />
            </SelectTrigger>
            <SelectContent>
              {PER_PAGE_OPTIONS.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page - 1)}
            disabled={page <= 1}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
          </Button>
        </div>
      </div>
      <Dialog open={selectedOrder != null} onOpenChange={(isOpen) => !isOpen && setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">Order #{selectedOrder.order_id}</DialogTitle>
                <DialogDescription>
                  Placed on {new Date(selectedOrder.createdAt).toLocaleString()}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-6 py-4">
                {/* Order Information Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2 rounded-lg border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Order Type</p>
                    <p className="text-base font-medium capitalize">{selectedOrder.order_type.replace('-', ' ')}</p>
                  </div>
                  <div className="space-y-2 rounded-lg border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</p>
                    <Badge variant={statusVariant(selectedOrder.order_status)} className="text-sm">
                      {selectedOrder.order_status.replace(/-/g, ' ')}
                    </Badge>
                  </div>
                  <div className="space-y-2 rounded-lg border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Payment Status</p>
                    <Badge variant={paymentVariant(selectedOrder.payment_status)} className="text-sm">
                      {selectedOrder.payment_status}
                    </Badge>
                  </div>
                </div>

                {/* Customer/Staff Information */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 rounded-lg border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Placed By</p>
                    <p className="text-base font-medium capitalize">
                      {selectedOrder.placed_by?.trim() || selectedOrder.user?.username || 'N/A'}
                    </p>
                    {selectedOrder.placed_by && selectedOrder.user?.username && (
                      <p className="text-xs text-muted-foreground">
                        Staff: {selectedOrder.user.username}
                      </p>
                    )}
                  </div>
                  {selectedOrder.table_number && (
                    <div className="space-y-2 rounded-lg border p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Table Number</p>
                      <p className="text-base font-medium">{selectedOrder.table_number}</p>
                    </div>
                  )}
                </div>

                {/* Items Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-base font-semibold">Order Items</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedOrder.items.length} item{selectedOrder.items.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[50px]">#</TableHead>
                          <TableHead>Item Name</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead className="text-right">Price</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">Line Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedOrder.items.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                              No items recorded for this order.
                            </TableCell>
                          </TableRow>
                        ) : (
                          selectedOrder.items.map((orderItem, index) => {
                            const itemTotal = Number(orderItem.price) * orderItem.quantity;
                            return (
                              <TableRow key={orderItem.order_item_id}>
                                <TableCell className="font-medium">{index + 1}</TableCell>
                                <TableCell className="font-medium">{orderItem.item.name}</TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs">
                                    {orderItem.item.category?.name || 
                                     (orderItem.item.category_id 
                                       ? categories.find(c => c.category_id === orderItem.item.category_id)?.name || `Category ${orderItem.item.category_id}`
                                       : 'Uncategorized')}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  {formatCurrency(Number(orderItem.price))}
                                </TableCell>
                                <TableCell className="text-right">{orderItem.quantity}</TableCell>
                                <TableCell className="text-right font-semibold">
                                  {formatCurrency(itemTotal)}
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Order Totals */}
                <div className="flex justify-end border-t pt-4">
                  <div className="w-full sm:w-80 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Sub-total:</span>
                      <span className="font-medium">
                        {formatCurrency(
                          selectedOrder.items.reduce(
                            (sum, item) => sum + Number(item.price) * item.quantity,
                            0
                          )
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t pt-2">
                      <span>Grand Total:</span>
                      <span>{formatCurrency(Number(selectedOrder.total_amount))}</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={printDialogOrderId !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setPrintDialogOrderId(null);
            setCustomerNameInput('');
          }
        }}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Print receipt</DialogTitle>
            <DialogDescription>
              Add the customer&apos;s name for the receipt. This information is only used for printing and is not saved.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <Label htmlFor="receipt-customer-name">Customer name</Label>
            <Input
              id="receipt-customer-name"
              value={customerNameInput}
              onChange={(event) => setCustomerNameInput(event.target.value)}
              placeholder="Optional"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPrintDialogOrderId(null);
                setCustomerNameInput('');
              }}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleConfirmPrint} disabled={printDialogOrderId == null}>
              Print
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrderDashboard;
