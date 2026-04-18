'use client';

import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, Search, Check, ChevronsUpDown } from 'lucide-react';
import { Order, OrderType, createOrder, updateOrder } from '@/lib/redux/ordersSlice';
import { AppDispatch, RootState } from '@/lib/redux/store';
import { fetchMenuData } from '@/lib/redux/menuSlice';
import axiosInstance from '@/lib/axios';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface LineItemForm {
  itemId: string;
  quantity: number;
}

const defaultLineItem: LineItemForm = { itemId: '', quantity: 1 };

const getInitialOrderType = (order?: Order) => order?.order_type ?? OrderType.DINE_IN;

const getInitialPlacedBy = (order?: Order) => order?.placed_by ?? '';

const getInitialTableNumber = (order?: Order) => order?.table_number ?? '';

const getInitialLineItems = (order?: Order): LineItemForm[] => {
  if (!order?.items?.length) {
    return [defaultLineItem];
  }

  return order.items.map((line) => {
    const itemId = line.item_id ?? line.item?.item_id;
    return {
      itemId: itemId ? String(itemId) : '',
      quantity: line.quantity,
    };
  });
};

interface OrderFormModalProps {
  mode: 'create' | 'edit';
  trigger: ReactNode;
  order?: Order;
}

export const OrderFormModal = ({ mode, trigger, order }: OrderFormModalProps) => {
  const [open, setOpen] = useState(false);
  const { user } = useSelector((state: RootState) => state.auth);
  const isWaiter = user?.role === 'waiter';
  const isAdminOrManager = user?.role === 'admin' || user?.role === 'manager';
  
  // Set default order type to DINE_IN for waiters
  const getDefaultOrderType = () => {
    if (mode === 'edit' && order) {
      return order.order_type;
    }
    return isWaiter ? OrderType.DINE_IN : getInitialOrderType(order);
  };

  // Set default placed by to logged-in user's name for waiters
  const getDefaultPlacedBy = () => {
    if (mode === 'edit' && order) {
      return order.placed_by ?? '';
    }
    return isWaiter ? (user?.username ?? '') : '';
  };

  const [orderType, setOrderType] = useState<OrderType>(() => getDefaultOrderType());
  const [lineItems, setLineItems] = useState<LineItemForm[]>(() => getInitialLineItems(order));
  const [placedBy, setPlacedBy] = useState(() => getDefaultPlacedBy());
  const [selectedWaiterId, setSelectedWaiterId] = useState<number | null>(null);
  const [tableNumber, setTableNumber] = useState(() => getInitialTableNumber(order));
  const [formError, setFormError] = useState<string | null>(null);
  const [waiters, setWaiters] = useState<Array<{ user_id: number; username: string }>>([]);
  const [isLoadingWaiters, setIsLoadingWaiters] = useState(false);
  const [tables, setTables] = useState<Array<{ table_id: number; table_number: string }>>([]);
  const [isLoadingTables, setIsLoadingTables] = useState(false);
  const [itemSearchOpen, setItemSearchOpen] = useState<Record<number, boolean>>({});

  const dispatch = useDispatch<AppDispatch>();
  const { items, categories, isLoading: isMenuLoading } = useSelector((state: RootState) => state.menu);
  const { isSubmitting, submitError } = useSelector((state: RootState) => state.orders);

  useEffect(() => {
    if (open) {
      dispatch(fetchMenuData());
      // Fetch waiters if user is admin or manager
      if (isAdminOrManager) {
        setIsLoadingWaiters(true);
        axiosInstance
          .get('/users/waiters')
          .then((response) => {
            setWaiters(response.data);
          })
          .catch((error) => {
            console.error('Failed to fetch waiters:', error);
          })
          .finally(() => {
            setIsLoadingWaiters(false);
          });
      }
      // Fetch tables if user is waiter
      if (isWaiter && user?.user_id) {
        setIsLoadingTables(true);
        axiosInstance
          .get(`/dine-in-tables/dropdown?user_id=${user.user_id}`)
          .then((response) => {
            setTables(response.data);
          })
          .catch((error) => {
            console.error('Failed to fetch tables:', error);
          })
          .finally(() => {
            setIsLoadingTables(false);
          });
      }
    }
  }, [open, dispatch, isAdminOrManager, isWaiter, user?.user_id]);

  // Fetch tables when waiter is selected (for admin/manager)
  useEffect(() => {
    if (isAdminOrManager && selectedWaiterId && orderType === OrderType.DINE_IN) {
      setIsLoadingTables(true);
      axiosInstance
        .get(`/dine-in-tables/dropdown?user_id=${selectedWaiterId}`)
        .then((response) => {
          setTables(response.data);
          setTableNumber(''); // Reset table number when waiter changes
        })
        .catch((error) => {
          console.error('Failed to fetch tables:', error);
          setTables([]);
        })
        .finally(() => {
          setIsLoadingTables(false);
        });
    } else if (isAdminOrManager && !selectedWaiterId) {
      setTables([]);
      setTableNumber('');
    }
  }, [selectedWaiterId, isAdminOrManager, orderType]);

  useEffect(() => {
    if (mode === 'edit' && open) {
      setOrderType(getInitialOrderType(order));
      setLineItems(getInitialLineItems(order));
      setPlacedBy(getInitialPlacedBy(order));
      setTableNumber(getInitialTableNumber(order));
      setFormError(null);
    } else if (mode === 'create' && open) {
      // Reset to defaults when creating new order
      setOrderType(getDefaultOrderType());
      setPlacedBy(getDefaultPlacedBy());
      setTableNumber('');
      setSelectedWaiterId(null);
    }
  }, [mode, open, order, user]);

  const categoryLookup = useMemo(() => {
    const lookup = new Map<number, string>();
    categories.forEach((category) => {
      lookup.set(category.category_id, category.name);
    });
    return lookup;
  }, [categories]);

  const handleLineItemChange = (index: number, field: 'itemId' | 'quantity', value: string | number) => {
    setLineItems((prev) => {
      const next = [...prev];
      if (field === 'quantity') {
        const numericValue = Math.max(1, Number(value) || 1);
        next[index] = { ...next[index], quantity: numericValue };
        return next;
      }
      next[index] = { ...next[index], itemId: String(value) };
      return next;
    });
  };

  const handleAddLineItem = () => {
    setLineItems((prev) => [...prev, { ...defaultLineItem }]);
  };

  const handleRemoveLineItem = (index: number) => {
    setLineItems((prev) => {
      if (prev.length === 1) {
        return [defaultLineItem];
      }
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleWaiterChange = (waiterUsername: string) => {
    setPlacedBy(waiterUsername);
    const waiter = waiters.find((w) => w.username === waiterUsername);
    setSelectedWaiterId(waiter?.user_id ?? null);
  };

  const resetForm = () => {
    if (mode === 'edit' && order) {
      setLineItems(getInitialLineItems(order));
      setOrderType(getInitialOrderType(order));
      setPlacedBy(getInitialPlacedBy(order));
      setTableNumber(getInitialTableNumber(order));
    } else {
      setLineItems([defaultLineItem]);
      setOrderType(getDefaultOrderType());
      setPlacedBy(getDefaultPlacedBy());
      setTableNumber('');
      setSelectedWaiterId(null);
    }
    setFormError(null);
    setItemSearchOpen({});
  };

  // Calculate totals
  const orderTotals = useMemo(() => {
    let subtotal = 0;
    const validItems = lineItems.filter((lineItem) => lineItem.itemId);
    
    validItems.forEach((lineItem) => {
      const item = items.find((i) => i.item_id === Number(lineItem.itemId));
      if (item) {
        subtotal += Number(item.price) * lineItem.quantity;
      }
    });

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      grandTotal: Math.round(subtotal * 100) / 100,
    };
  }, [lineItems, items]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const payloadItems = lineItems
      .filter((lineItem) => lineItem.itemId)
      .map((lineItem) => ({
        item_id: Number(lineItem.itemId),
        quantity: lineItem.quantity,
      }));

    if (!payloadItems.length) {
      setFormError('Please select at least one menu item.');
      return;
    }

    const trimmedPlacedBy = placedBy.trim();
    if (orderType === OrderType.DINE_IN && !trimmedPlacedBy) {
      setFormError('Please enter who placed the order for dine-in service.');
      return;
    }

    const payload: { order_type: OrderType; items: { item_id: number; quantity: number }[]; placed_by?: string; table_number?: string } = {
      order_type: orderType,
      items: payloadItems,
    };

    if (orderType === OrderType.DINE_IN) {
      payload.placed_by = trimmedPlacedBy;
      const trimmedTableNumber = tableNumber.trim();
      if (trimmedTableNumber) {
        payload.table_number = trimmedTableNumber;
      }
    }

    try {
      if (mode === 'edit') {
        if (!order) {
          throw new Error('No order selected for editing.');
        }
        await dispatch(updateOrder({ orderId: order.order_id, ...payload })).unwrap();
      } else {
        await dispatch(createOrder(payload)).unwrap();
      }
      resetForm();
      setOpen(false);
    } catch {
      // The Redux slice exposes the error message via submitError
    }
  };

  const handleDialogChange = (value: boolean) => {
    // Don't close modal if there's an error
    if (!value && submitError) {
      return;
    }
    setOpen(value);
    if (!value) {
      resetForm();
    }
  };

  const hasMenuData = items.length > 0 || categories.length > 0;
  const title = mode === 'edit' ? 'Edit Order' : 'Create New Order';
  const description =
    mode === 'edit'
      ? 'Update the order details or adjust the items and quantities.'
      : 'Capture dine-in or takeaway requests and send them to the kitchen.';
  const submitLabel = mode === 'edit' ? 'Save Changes' : 'Create Order';
  const pendingLabel = mode === 'edit' ? 'Saving...' : 'Creating...';

  // Get selected items with details
  const selectedItemsWithDetails = useMemo(() => {
    return lineItems
      .filter((lineItem) => lineItem.itemId)
      .map((lineItem) => {
        const item = items.find((i) => i.item_id === Number(lineItem.itemId));
        if (!item) return null;
        const price = Number(item.price);
        const lineTotal = price * lineItem.quantity;
        return {
          ...lineItem,
          item,
          price,
          lineTotal: Math.round(lineTotal * 100) / 100,
          categoryName: categoryLookup.get(item.category_id) ?? 'Uncategorized',
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [lineItems, items, categoryLookup]);

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[640px] md:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {isMenuLoading && !hasMenuData ? (
          <p className="py-4 text-sm text-muted-foreground">Loading menu data...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 py-4">
            {/* Order Type and Dine-in Fields */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor={`order-type-${mode}`}>Order Type</Label>
                <Select value={orderType} onValueChange={(value) => setOrderType(value as OrderType)}>
                  <SelectTrigger id={`order-type-${mode}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={OrderType.DINE_IN}>Dine-in</SelectItem>
                    <SelectItem value={OrderType.TAKEAWAY}>Takeaway</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {orderType === OrderType.DINE_IN && (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor={`placed-by-${mode}`}>Placed By</Label>
                    {isAdminOrManager ? (
                      <Select 
                        value={placedBy} 
                        onValueChange={handleWaiterChange} 
                        disabled={isLoadingWaiters}
                      >
                        <SelectTrigger id={`placed-by-${mode}`}>
                          <SelectValue placeholder={isLoadingWaiters ? 'Loading waiters...' : 'Select waiter'} />
                        </SelectTrigger>
                        <SelectContent>
                          {waiters.map((waiter) => (
                            <SelectItem key={waiter.user_id} value={waiter.username}>
                              {waiter.username}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id={`placed-by-${mode}`}
                        value={placedBy}
                        onChange={(event) => setPlacedBy(event.target.value)}
                        placeholder="e.g. Table 4 - Ali"
                        readOnly={isWaiter}
                        className={isWaiter ? 'bg-muted' : ''}
                      />
                    )}
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor={`table-number-${mode}`}>Table Number</Label>
                    {isWaiter ? (
                      <Select value={tableNumber} onValueChange={setTableNumber} disabled={isLoadingTables}>
                        <SelectTrigger id={`table-number-${mode}`}>
                          <SelectValue placeholder={isLoadingTables ? 'Loading tables...' : 'Select table'} />
                        </SelectTrigger>
                        <SelectContent>
                          {tables.map((table) => (
                            <SelectItem key={table.table_id} value={table.table_number}>
                              {table.table_number}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : isAdminOrManager && selectedWaiterId ? (
                      <Select value={tableNumber} onValueChange={setTableNumber} disabled={isLoadingTables}>
                        <SelectTrigger id={`table-number-${mode}`}>
                          <SelectValue placeholder={isLoadingTables ? 'Loading tables...' : 'Select table'} />
                        </SelectTrigger>
                        <SelectContent>
                          {tables.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              No tables available for this waiter
                            </div>
                          ) : (
                            tables.map((table) => (
                              <SelectItem key={table.table_id} value={table.table_number}>
                                {table.table_number}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id={`table-number-${mode}`}
                        value={tableNumber}
                        onChange={(event) => setTableNumber(event.target.value)}
                        placeholder="e.g. Table 1"
                        disabled={!selectedWaiterId && isAdminOrManager}
                      />
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Add Items Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Order Items</Label>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={handleAddLineItem}
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Item
                </Button>
              </div>

              <div className="space-y-3">
                {lineItems.map((lineItem, index) => {
                  const selectedItem = lineItem.itemId ? items.find((i) => i.item_id === Number(lineItem.itemId)) : null;
                  const itemSearchValue = itemSearchOpen[index] ?? false;

                  return (
                    <div key={`${mode}-line-${index}`} className="flex items-start gap-3 p-3 border rounded-lg">
                      <div className="flex-1 grid gap-3 md:grid-cols-[2fr_1fr_auto]">
                        <div className="grid gap-2">
                          <Label className="text-xs text-muted-foreground">Menu Item</Label>
                          <Popover 
                            open={itemSearchValue} 
                            onOpenChange={(open) => setItemSearchOpen((prev) => ({ ...prev, [index]: open }))}
                          >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                  "w-full justify-between",
                                  !selectedItem && "text-muted-foreground"
                                )}
                              >
                                {selectedItem 
                                  ? `${selectedItem.name} - ${formatCurrency(Number(selectedItem.price))}`
                                  : "Search and select item..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[400px] p-0" align="start">
                              <Command>
                                <CommandInput placeholder="Search items..." />
                                <CommandList>
                                  <CommandEmpty>No items found.</CommandEmpty>
                                  <CommandGroup>
                                    {items.map((item) => {
                                      const categoryName = categoryLookup.get(item.category_id) ?? 'Uncategorized';
                                      const isSelected = lineItem.itemId === String(item.item_id);
                                      return (
                                        <CommandItem
                                          key={item.item_id}
                                          value={`${item.name} ${categoryName}`}
                                          onSelect={() => {
                                            handleLineItemChange(index, 'itemId', String(item.item_id));
                                            setItemSearchOpen((prev) => ({ ...prev, [index]: false }));
                                          }}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              isSelected ? "opacity-100" : "opacity-0"
                                            )}
                                          />
                                          <div className="flex-1">
                                            <div className="font-medium">{item.name}</div>
                                            <div className="text-xs text-muted-foreground">
                                              {categoryName} · {formatCurrency(Number(item.price))}
                                            </div>
                                          </div>
                                        </CommandItem>
                                      );
                                    })}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="grid gap-2">
                          <Label className="text-xs text-muted-foreground">Quantity</Label>
                          <Input
                            type="number"
                            min={1}
                            value={lineItem.quantity}
                            onChange={(event) => handleLineItemChange(index, 'quantity', event.target.value)}
                            className="w-full"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveLineItem(index)}
                          disabled={lineItems.length === 1}
                          className="mt-6"
                          aria-label="Remove line item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Items Table */}
            {selectedItemsWithDetails.length > 0 && (
              <div className="space-y-3">
                <Label className="text-base font-semibold">Order Summary</Label>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[50px]">#</TableHead>
                        <TableHead>Item</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Price</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Line Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedItemsWithDetails.map((lineItem, index) => (
                        <TableRow key={`summary-${index}`}>
                          <TableCell className="font-medium">{index + 1}</TableCell>
                          <TableCell className="font-medium">{lineItem.item.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{lineItem.categoryName}</Badge>
                          </TableCell>
                          <TableCell className="text-right">{formatCurrency(lineItem.price)}</TableCell>
                          <TableCell className="text-right">{lineItem.quantity}</TableCell>
                          <TableCell className="text-right font-semibold">
                            {formatCurrency(lineItem.lineTotal)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Totals */}
                <div className="flex justify-end">
                  <div className="w-full md:w-80 space-y-2 border-t pt-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Sub-total:</span>
                      <span className="font-medium">{formatCurrency(orderTotals.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-base font-semibold border-t pt-2">
                      <span>Grand Total:</span>
                      <span>{formatCurrency(orderTotals.grandTotal)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {formError && <p className="text-sm text-red-500">{formError}</p>}
            {submitError && <p className="text-sm text-red-500">{submitError}</p>}

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || selectedItemsWithDetails.length === 0}>
                {isSubmitting ? pendingLabel : submitLabel}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

const CreateOrderModal = () => {
  return <OrderFormModal mode="create" trigger={<Button>New Order</Button>} />;
};

export default CreateOrderModal;
