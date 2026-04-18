'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDashboardSummary, setRange, type DashboardItemSummary } from '@/lib/redux/dashboardSlice';
import type { AppDispatch, RootState } from '@/lib/redux/store';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Progress } from '@/components/ui/progress';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const rangeOptions = [
  { value: 1, label: 'Last 24 hours' },
  { value: 3, label: 'Last 3 days' },
  { value: 7, label: 'Last 7 days' },
  { value: 15, label: 'Last 15 days' },
  { value: 30, label: 'Last 30 days' },
];

const palette = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

const formatLabel = (value: string) =>
  value
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const DashboardOverview = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { data, isLoading, error, range } = useSelector((state: RootState) => state.dashboard);
  const [selectedItemId, setSelectedItemId] = useState<'all' | number>('all');

  const numberFormatter = useMemo(() => new Intl.NumberFormat('en-US'), []);

  useEffect(() => {
    dispatch(fetchDashboardSummary(range));
  }, [dispatch, range]);

  useEffect(() => {
    if (!data) return;
    if (selectedItemId !== 'all' && !data.itemSummaries.some((item) => item.itemId === selectedItemId)) {
      setSelectedItemId('all');
    }
  }, [data, selectedItemId]);

  const aggregatedItemSummary = useMemo<DashboardItemSummary | null>(() => {
    if (!data) return null;
    const totals = data.itemSummaries.reduce<DashboardItemSummary>(
      (acc, item) => {
        acc.quantitySold += item.quantitySold;
        acc.orderCount += item.orderCount;
        acc.revenue += item.revenue;
        return acc;
      },
      { itemId: 0, name: 'All Items', quantitySold: 0, orderCount: 0, revenue: 0, averagePrice: 0 },
    );
    totals.revenue = Number(totals.revenue.toFixed(2));
    totals.averagePrice = totals.quantitySold > 0 ? Number((totals.revenue / totals.quantitySold).toFixed(2)) : 0;
    return totals;
  }, [data]);

  const selectedItem = useMemo<DashboardItemSummary | null>(() => {
    if (!data) return null;
    if (selectedItemId === 'all') {
      return aggregatedItemSummary;
    }
    return data.itemSummaries.find((item) => item.itemId === selectedItemId) ?? null;
  }, [aggregatedItemSummary, data, selectedItemId]);

  const paymentMethodsConfig = useMemo<ChartConfig>(() => {
    if (!data) return {} as ChartConfig;
    return data.paymentMethods.reduce((acc, method, index) => {
      acc[method.method] = {
        label: formatLabel(method.method),
        color: palette[index % palette.length],
      };
      return acc;
    }, {} as ChartConfig);
  }, [data]);

  const topItemsChartData = useMemo(() => {
    if (!data) return [] as Array<{ name: string; revenue: number; quantitySold: number }>;
    return data.topItems.map((item) => ({
      name: item.name,
      revenue: item.revenue,
      quantitySold: item.quantitySold,
    }));
  }, [data]);

  const itemOptions = useMemo(() => {
    if (!data) return [] as DashboardItemSummary[];
    return [...data.itemSummaries].sort((a, b) => a.name.localeCompare(b.name));
  }, [data]);

  const handleRangeChange = (value: string) => {
    const numericRange = Number(value);
    if (!Number.isNaN(numericRange)) {
      dispatch(setRange(numericRange));
    }
  };

  const handleItemChange = (value: string) => {
    if (value === 'all') {
      setSelectedItemId('all');
    } else {
      const parsed = Number(value);
      if (!Number.isNaN(parsed)) {
        setSelectedItemId(parsed);
      }
    }
  };

  const lastUpdated = data ? new Date(data.generatedAt).toLocaleString() : null;
  const totalOrders = data?.summary.totalOrders ?? 0;
  const totalPayments = data?.paymentMethods.reduce((sum, method) => sum + method.count, 0) ?? 0;

  if (!data && isLoading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading dashboard analytics...
      </div>
    );
  }

  if (error && !data) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Unable to load dashboard</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!data) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        No dashboard data available yet.
      </div>
    );
  }

  const statusEntries = Object.entries(data.ordersByStatus).sort(([, a], [, b]) => b - a);
  const typeEntries = Object.entries(data.ordersByType).sort(([, a], [, b]) => b - a);

  const salesTrendConfig: ChartConfig = {
    orders: { label: 'Orders', color: 'hsl(var(--chart-1))' },
    revenue: { label: 'Revenue', color: 'hsl(var(--chart-2))' },
  };

  const topItemsConfig: ChartConfig = {
    revenue: { label: 'Revenue', color: 'hsl(var(--chart-1))' },
    quantitySold: { label: 'Quantity Sold', color: 'hsl(var(--chart-2))' },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Business Overview</h2>
          <p className="text-sm text-muted-foreground">
            Performance for the last {range} day{range === 1 ? '' : 's'}
            {lastUpdated ? ` · Updated ${lastUpdated}` : ''}
          </p>
          {error && (
            <p className="mt-2 text-sm text-red-500">{error}</p>
          )}
        </div>
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:w-48">
            <Select value={String(range)} onValueChange={handleRangeChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                {rangeOptions.map((option) => (
                  <SelectItem key={option.value} value={String(option.value)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {isLoading && (
            <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
              Refreshing data...
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Revenue</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(data.summary.totalRevenue)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Average order value {formatCurrency(data.summary.averageOrderValue)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Orders</CardDescription>
            <CardTitle className="text-2xl">{numberFormatter.format(data.summary.totalOrders)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Completed orders {numberFormatter.format(data.summary.completedOrders)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Completed Payments</CardDescription>
            <CardTitle className="text-2xl">{numberFormatter.format(totalPayments)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Pending payments {numberFormatter.format(data.summary.pendingPayments)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Top Item (by revenue)</CardDescription>
            <CardTitle className="text-2xl">
              {data.topItems.length > 0 ? data.topItems[0].name : 'No sales yet'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {data.topItems.length > 0
                ? `${formatCurrency(data.topItems[0].revenue)} · ${numberFormatter.format(data.topItems[0].quantitySold)} sold`
                : 'Track best sellers as orders come in.'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Sales &amp; Orders Trend</CardTitle>
            <CardDescription>Daily revenue and order volume across the selected range.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={salesTrendConfig} className="h-[320px]">
              <LineChart data={data.salesTrend}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="date" tickMargin={8} tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} />
                <YAxis
                  yAxisId="orders"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                  tickFormatter={(value) => numberFormatter.format(value)}
                />
                <YAxis
                  yAxisId="revenue"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  width={60}
                  tickFormatter={(value) => formatCurrency(value).replace('RS.', 'RS.\u2009')}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(label) => new Date(label as string).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                      formatter={(value, name) => {
                        if (typeof value !== 'number') return value;
                        if (name === 'orders') {
                          return <span>{numberFormatter.format(value)} orders</span>;
                        }
                        return <span>{formatCurrency(value)}</span>;
                      }}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Line type="monotone" dataKey="orders" stroke="var(--color-orders)" strokeWidth={2} dot={false} yAxisId="orders" />
                <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2} dot={false} yAxisId="revenue" />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Payments by Method</CardTitle>
            <CardDescription>Breakdown of completed transactions.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.paymentMethods.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments recorded for this range.</p>
            ) : (
              <ChartContainer config={paymentMethodsConfig} className="mx-auto h-[320px] w-full max-w-sm">
                <PieChart>
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        hideLabel
                        formatter={(value, name, _item, _index, payload) => {
                          if (typeof value !== 'number' || !payload || !Array.isArray(payload) || payload.length === 0) return value;
                          const paymentData = payload[0] as { count?: number };
                          const paymentCount = typeof paymentData.count === 'number' ? paymentData.count : 0;
                          return (
                            <span>
                              {formatCurrency(value)} · {numberFormatter.format(paymentCount)} payments
                            </span>
                          );
                        }}
                      />
                    }
                  />
                  <Pie
                    data={data.paymentMethods}
                    dataKey="amount"
                    nameKey="method"
                    innerRadius={60}
                    outerRadius={110}
                    paddingAngle={4}
                  >
                    {data.paymentMethods.map((method, index) => (
                      <Cell key={method.method} fill={palette[index % palette.length]} />
                    ))}
                  </Pie>
                  <ChartLegend content={<ChartLegendContent />} />
                </PieChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Order Breakdown</CardTitle>
            <CardDescription>Status and type distribution for {numberFormatter.format(totalOrders)} orders.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="mb-2 text-sm font-medium text-muted-foreground">By Status</p>
              <div className="space-y-3">
                {statusEntries.map(([status, value]) => (
                  <div key={status} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{formatLabel(status)}</span>
                      <span className="font-medium">{numberFormatter.format(value)}</span>
                    </div>
                    <Progress value={totalOrders ? (value / totalOrders) * 100 : 0} className="h-2" />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-muted-foreground">By Order Type</p>
              <div className="space-y-3">
                {typeEntries.map(([type, value]) => (
                  <div key={type} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{formatLabel(type)}</span>
                      <span className="font-medium">{numberFormatter.format(value)}</span>
                    </div>
                    <Progress value={totalOrders ? (value / totalOrders) * 100 : 0} className="h-2" />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top Items</CardTitle>
            <CardDescription>Revenue and quantity for the best performing menu items.</CardDescription>
          </CardHeader>
          <CardContent>
            {topItemsChartData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No completed orders for this range.</p>
            ) : (
              <ChartContainer config={topItemsConfig} className="h-[320px]">
                <ComposedChart data={topItemsChartData}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} angle={-15} textAnchor="end" height={80} />
                  <YAxis
                    yAxisId="revenue"
                    axisLine={false}
                    tickLine={false}
                    width={60}
                    tickFormatter={(value) => formatCurrency(value).replace('RS.', 'RS.\u2009')}
                  />
                  <YAxis
                    yAxisId="quantitySold"
                    orientation="right"
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    width={40}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value, name) => {
                          if (typeof value !== 'number') return value;
                          if (name === 'revenue') {
                            return <span>{formatCurrency(value)}</span>;
                          }
                          if (name === 'quantitySold') {
                            return <span>{numberFormatter.format(value)} sold</span>;
                          }
                          return value;
                        }}
                      />
                    }
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="revenue" yAxisId="revenue" fill="var(--color-revenue)" radius={[6, 6, 0, 0]} />
                  <Line type="monotone" dataKey="quantitySold" yAxisId="quantitySold" stroke="var(--color-quantitySold)" strokeWidth={2} />
                </ComposedChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Item Performance Summary</CardTitle>
          <CardDescription>Select any menu item to see how many orders it fulfilled and revenue generated.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="w-full sm:w-72">
            <Select value={selectedItemId === 'all' ? 'all' : String(selectedItemId)} onValueChange={handleItemChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select item" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All items</SelectItem>
                {itemOptions.map((item) => (
                  <SelectItem key={item.itemId} value={String(item.itemId)}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedItem ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">Orders fulfilled</p>
                <p className="text-2xl font-semibold">{numberFormatter.format(selectedItem.orderCount)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Quantity sold</p>
                <p className="text-2xl font-semibold">{numberFormatter.format(selectedItem.quantitySold)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Revenue</p>
                <p className="text-2xl font-semibold">{formatCurrency(selectedItem.revenue)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Average price</p>
                <p className="text-2xl font-semibold">{formatCurrency(selectedItem.averagePrice)}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No sales recorded for the selected item.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardOverview;
