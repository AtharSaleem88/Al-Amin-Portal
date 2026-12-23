import { RainbowOrder } from '@/app/features/orders/data';
import { PortalOrder } from './portal-orders.api';

export function toConsoleOrder(order: PortalOrder): RainbowOrder {
  const customerName = order.customerName?.trim();
  const date = order.orderDate ? new Date(order.orderDate) : null;
  const dateParts = date && !isNaN(date.getTime()) ? {
    date: date.toLocaleDateString('en-GB'), time: date.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'}),
    fullTimestamp: date.toLocaleString('en-GB', {hour12:false}).replace(',', ''),
  } : { date:'—', time:'—', fullTimestamp:'' };
  const states: Record<string, RainbowOrder['status']> = { Received:'Placed', Accepted:'Accepted', AssignedToRider:'Rider assigned', Completed:'Delivered', Cancelled:'Cancelled', Modified:'Placed' };
  return {
    id: order.id, orderDate: order.orderDate, orderNo: order.orderNo || 'Number unavailable', dailyOrderNo: Number(order.orderNo?.split('-').pop()) || 0,
    uniqueCode: order.orderNo || '—', source: order.orderFrom || '—', ...dateParts,
    paymentType: order.paymentMethod === 'CashOnDelivery' ? 'COD' : 'Online', paymentChannel: order.paymentMethod,
    paymentVerified: order.paymentStatus === 'Paid', branch:'Al-Amin Hypermart', branchCode:'AL-AMIN', deviceType:'Web Browser',
    status: states[order.status] || 'Pending',
    customer: { name:customerName && customerName.toLowerCase() !== 'guest' ? customerName : 'Name unavailable', phone:order.customerPhone || '', email:order.customerEmail || '',
      deliveryAddress:order.deliveryAddress, tradeArea:'—', totalOrders:order.customerOrderCount || 0, isRepeatCustomer:(order.customerOrderCount || 0)>1 },
    assignedRider:order.riderId?{id:order.riderId,name:order.riderName||'—',phone:order.riderPhone||'',email:order.riderEmail||'',deliveryStatus:'Assigned'}:undefined,
    deliveryBy:'—', deliveryTimeType:'ASAP', deliveryEta:'—', trackingId:'—',
    subtotal:order.subTotal ?? order.totalAmount ?? 0, deliveryFee:order.deliveryFee || 0, packagingFee:order.bagFee || 0,
    discount:order.discountAmount || 0, totalAmount:order.totalAmount || 0, substitutionNotes:order.note || '',
    cancellationReason:order.cancelReason || undefined,
    items:(order.items || []).map(line => ({ itemId:line.productId, name:line.name, barcode:'—', sku:'—',
      image:line.image || '', orderedQty:line.quantity || 0, deliveredQty:order.status==='Completed'?(line.quantity || 0):0,
      originalPrice:line.unitPrice || 0, finalPrice:line.unitPrice || 0, discountPercent:0, totalPrice:line.amount || 0,
      specialInstructions: line.specialInstructions,
    })),
  };
}
