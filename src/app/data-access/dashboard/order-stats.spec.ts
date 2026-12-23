import type { PortalOrder } from '@data/orders/portal-orders.api';
import { chartStart, orderHeatMap, orderStats, orderTrend, storeHour } from './order-stats';

const order = (id: string, orderDate: string, status: string, totalAmount: number, extra: Partial<PortalOrder> = {}) => ({
  id, orderNo: id, orderDate, status, totalAmount, customerName: null, customerPhone: 'p-' + id, deliveryAddress: '',
  paymentMethod: 'CashOnDelivery', paymentStatus: 'Pending', itemCount: 1, orderFrom: 'Web', customerOrderCount: 1, ...extra,
}) as PortalOrder;

describe('Dashboard order statistics', () => {
  const orders = [
    order('1', '2026-12-22T10:30:00', 'Completed', 1000),
    order('2', '2026-12-22T11:00:00', 'Cancelled', 500, { orderFrom: 'App' }),
    order('3', '2026-12-22T17:00:00', 'AssignedToRider', 300, { customerOrderCount: 4 }),
    order('4', '2026-12-21T17:00:00', 'Completed', 700),
  ];
  const today = { start: '2026-12-22', end: '2026-12-22' };

  it('counts only the selected days and leaves cancelled orders out of sales', () => {
    const stats = orderStats(orders, today);
    expect([stats.orders, stats.sales, stats.completed, stats.cancelled, stats.dispatched]).toEqual([3, 1300, 1, 1, 1]);
    expect(stats.newCustomers).toBe(2);
    expect(stats.sources.map(item => [item.name, item.count])).toEqual([['Web', 2], ['App', 1]]);
    expect(stats.payments[0].name).toBe('Cash On Delivery');
  });

  it('does not invent a new customer count when order history is missing', () => {
    expect(orderStats([order('1', '2026-12-22T10:30:00', 'Completed', 1, { customerOrderCount: undefined })], today).newCustomers).toBeNull();
  });

  it('converts UTC timestamps to store time and keeps local ones', () => {
    expect(storeHour('2026-12-21T20:15:00Z')).toBe('2026-12-22 01');
    expect(storeHour('2026-12-21T20:15:00')).toBe('2026-12-21 20');
  });

  it('builds day and month trends and the weekday heat map', () => {
    const days = orderTrend(orders, 'Day', '2026-12-22');
    expect(days.slice(-2).map(item => [item.label, item.sales, item.orders])).toEqual([['Mon', 700, 1], ['Today', 1300, 3]]);
    expect(orderTrend(orders, 'Year', '2026-01-15').map(item => item.label)).toEqual(['November', 'December', 'January']);
    expect(chartStart('2026-01-15')).toBe('2025-11-01');
    expect(orderHeatMap(orders, today).find(row => row.name === 'Tue')?.data.map(item => item.y)).toEqual([0, 2, 0, 1, 0, 0]);
  });
});
