import type { PortalOrder } from '@data/orders/portal-orders.api';

const DAY_MS = 86400000;
const storeTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

export interface DateRange { start: string; end: string }
export interface OrderShare { name: string; count: number; amount: number; percentage: number }
export interface OrderStats {
  orders: number;
  sales: number;
  completed: number;
  cancelled: number;
  dispatched: number;
  preparing: number;
  newCustomers: number | null;
  sources: OrderShare[];
  payments: OrderShare[];
}

/** Today's date at the store, as YYYY-MM-DD. */
export function storeToday(): string {
  return storeTime.format(new Date()).slice(0, 10);
}

export function addDays(day: string, count: number): string {
  return new Date(Date.parse(day) + count * DAY_MS).toISOString().slice(0, 10);
}

/** Store-local "YYYY-MM-DD HH". Timestamps without an offset are already store-local. */
export function storeHour(value: string | null): string {
  if (!value) return '';
  const local = /(?:Z|[+-]\d\d:?\d\d)$/i.test(value) ? storeTime.format(new Date(value)) : value.replace('T', ' ');
  return local.slice(0, 13);
}

export function ordersBetween(orders: PortalOrder[], { start, end }: DateRange): PortalOrder[] {
  return orders.filter(order => {
    const day = storeHour(order.orderDate).slice(0, 10);
    return day >= start && day <= end;
  });
}

function sales(orders: PortalOrder[]): number {
  return orders.reduce((sum, order) => sum + (order.status === 'Cancelled' ? 0 : order.totalAmount ?? 0), 0);
}

function percent(part: number, total: number): number {
  return total ? Math.round(part / total * 1000) / 10 : 0;
}

function share(orders: PortalOrder[], key: (order: PortalOrder) => string | null): OrderShare[] {
  const groups = new Map<string, PortalOrder[]>();
  for (const order of orders) {
    const name = key(order)?.replace(/([a-z])([A-Z])/g, '$1 $2') || 'Not recorded';
    groups.set(name, [...groups.get(name) ?? [], order]);
  }
  return [...groups].map(([name, rows]) => ({
    name, count: rows.length, amount: sales(rows), percentage: percent(rows.length, orders.length),
  })).sort((a, b) => b.count - a.count);
}

/**
 * A customer is new when every order they ever placed is on or after the start day.
 * `orders` must hold all orders from the start day until now.
 */
function newCustomers(orders: PortalOrder[], range: DateRange): number | null {
  const placed = new Map<string, { total: number; count: number; first: string }>();
  for (const order of orders) {
    const day = storeHour(order.orderDate).slice(0, 10);
    if (day < range.start) continue;
    if (order.customerOrderCount === undefined) return null;
    const customer = order.customerPhone || order.customerEmail;
    if (!customer) continue;
    const entry = placed.get(customer) ?? { total: 0, count: 0, first: day };
    entry.count++;
    entry.total = Math.max(entry.total, order.customerOrderCount);
    if (day < entry.first) entry.first = day;
    placed.set(customer, entry);
  }
  return [...placed.values()].filter(entry => entry.total <= entry.count && entry.first <= range.end).length;
}

export function orderStats(orders: PortalOrder[], range: DateRange): OrderStats {
  const rows = ordersBetween(orders, range);
  const count = (...statuses: string[]) => rows.filter(order => statuses.includes(order.status)).length;
  return {
    orders: rows.length,
    sales: sales(rows),
    completed: count('Completed'),
    cancelled: count('Cancelled'),
    dispatched: count('AssignedToRider'),
    preparing: count('Received', 'Accepted', 'Modified'),
    newCustomers: newCustomers(orders, range),
    sources: share(rows, order => order.orderFrom),
    payments: share(rows, order => order.paymentMethod),
  };
}

export interface TrendPoint { label: string; sales: number; orders: number }

export function chartStart(today: string): string {
  const [year, month] = today.split('-').map(Number);
  return new Date(Date.UTC(year, month - 3, 1)).toISOString().slice(0, 10);
}

/** The last seven days, four weeks or three months, ending today. */
export function orderTrend(orders: PortalOrder[], period: 'Day' | 'Month' | 'Year', today: string): TrendPoint[] {
  const point = (label: string, start: string, end: string): TrendPoint => {
    const rows = ordersBetween(orders, { start, end });
    return { label, sales: sales(rows), orders: rows.length };
  };
  const name = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Date(day).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
  if (period === 'Day') {
    return [6, 5, 4, 3, 2, 1, 0].map(back => {
      const day = addDays(today, -back);
      return point(back ? name(day, { weekday: 'short' }) : 'Today', day, day);
    });
  }
  if (period === 'Month') {
    return [3, 2, 1, 0].map(back => point('Week ' + (4 - back), addDays(today, -7 * back - 6), addDays(today, -7 * back)));
  }
  const [year, month] = today.split('-').map(Number);
  return [2, 1, 0].map(back => {
    const start = new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(year, month - back, 0)).toISOString().slice(0, 10);
    return point(name(start, { month: 'long' }), start, end);
  });
}

const heatSlots = [[0, 9, '8 AM'], [10, 12, '11 AM'], [13, 15, '2 PM'], [16, 18, '5 PM'], [19, 21, '8 PM'], [22, 23, '10 PM']] as const;

/** Order counts by weekday and time slot, Sunday first. */
export function orderHeatMap(orders: PortalOrder[], range: DateRange) {
  const rows = ordersBetween(orders, range).map(order => {
    const at = storeHour(order.orderDate);
    return { weekday: new Date(at.slice(0, 10)).getUTCDay(), hour: Number(at.slice(11, 13)) };
  });
  return [[0, 'Sun'], [6, 'Sat'], [5, 'Fri'], [4, 'Thu'], [3, 'Wed'], [2, 'Tue'], [1, 'Mon']].map(([weekday, name]) => ({
    name: String(name),
    data: heatSlots.map(([from, to, x]) => ({
      x, y: rows.filter(row => row.weekday === weekday && row.hour >= from && row.hour <= to).length,
    })),
  }));
}
