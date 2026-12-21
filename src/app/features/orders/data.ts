import type { StateType } from '@component/state-card/state-card';
import type {
  OrderLifecycleStatus,
  PriorityTier,
  OrderPriorityDetails,
  OrderException,
  OrderUrgency
} from '@core/models/workflow.model';

export type { OrderLifecycleStatus, PriorityTier, OrderPriorityDetails, OrderException, OrderUrgency };

export interface SpecificReplacementChoice {
  name: string;
  price: number;
  image?: string;
  sku?: string;
}

export interface RainbowOrderItem {
  itemId: string;
  name: string;
  barcode: string;
  sku: string;
  image: string;
  orderedQty: number;
  deliveredQty: number;
  originalPrice: number;
  discountPercent: number;
  finalPrice: number;
  totalPrice: number;
  specialInstructions?: string | null;
  isOverridden?: boolean;
  // Out of stock & customer substitution options (matching customer app)
  isOutOfStock?: boolean;
  substitutionOption?: 'specific_item' | 'best_match' | 'notify_me';
  specificReplacements?: SpecificReplacementChoice[];
  substitutionStatus?: 'None' | 'Substituted' | 'Removed' | 'Pending Choice';
  originalItemName?: string;
  originalItemPrice?: number;
  substituteItemName?: string;
  substituteItemPrice?: number;
  substituteSku?: string;
}

export interface AssignedDispatcher {
  id: string; // e.g. 'DSP-VAL-01'
  name: string; // 'Haris Mehmood'
  bayNumber: string; // 'Staging Bay 1'
  assignedAt: string;
  phone?: string;
  avatar?: string;
  status?: 'Queued' | 'Picking' | 'Ready to Pick';
}

export interface AssignedRider {
  id: string;
  name: string;
  phone: string;
  email?: string;
  avatar?: string;
  isOnline?: boolean;
  vehicleType?: string;
  vehicleRegNo?: string;
  rating?: number;
  assignedAt?: string;
  deliveryStatus?: 'Assigned' | 'Picked Up' | 'En Route' | 'Delivered';
}

export interface RainbowOrder {
  orderNo?: string;
  id: string; // e.g. 32440315
  orderDate?: string | null;
  dailyOrderNo: number; // e.g. 29
  uniqueCode: string; // e.g. 'FZNJ-WLUG6'
  source: string; // 'Google' | 'App' | 'Web'
  time: string; // '07:06 PM'
  date: string; // '14/Oct/2026'
  fullTimestamp: string; // '14/10/2026 19:06:39'
  paymentType: 'COD' | 'CAOD' | 'Online';
  paymentChannel: string; // 'COD' | 'CAOD' | 'Online Credit/Debit'
  paymentVerified: boolean;
  branch: string; // 'Rainbow Cash & Carry - Valencia'
  branchCode: string; // 'VAL-01'
  deviceType: 'Android' | 'iOS' | 'Web Browser';
  appVersion?: string; // '1.1.8 + 18'
  status: OrderLifecycleStatus;
  
  // Operational Priority & Urgency
  urgency?: OrderUrgency;
  priorityScore?: number;
  priorityTier?: PriorityTier;
  priorityDetails?: OrderPriorityDetails;

  // Operational Exceptions & Flagged Status
  hasException?: boolean;
  exception?: OrderException;

  // Out-of-Stock & Customer Substitution Preferences
  substitutionPreference?: 'Call Me' | 'Best Alternative' | 'Remove & Refund' | 'Cancel Order';
  substitutionNotes?: string;
  hasOutOfStockItems?: boolean;

  // Delivery slot and queue age
  queueAgeMins?: number;
  deliverySlotWindow?: string;

  // Cancellation & Refund Records
  cancellationReason?: string;
  refundAmount?: number;
  refundStatus?: 'Pending' | 'Approved' | 'Processed' | 'Rejected';
  refundApprovedBy?: string;
  
  // Customer details
  customer: {
    name: string;
    phone: string;
    email: string;
    deliveryAddress: string;
    tradeArea: string;
    totalOrders: number;
    isRepeatCustomer: boolean;
    locationCoordinates?: { lat: number; lng: number };
  };

  // Dispatch & Logistics
  deliveryBy: string; // 'Blink' | 'Rainbow Fleet'
  deliveryTimeType: 'ASAP' | 'Scheduled';
  deliveryEta: string; // '150' mins
  trackingId: string; // 'BLNK-32440315-PK'

  // Store Dispatcher Queue & Verification Flow
  dispatcherQueueStatus?: 'Pending Verification' | 'In Dispatcher Queue' | 'Ready to Pick' | 'Dispatched';
  assignedDispatcher?: AssignedDispatcher;
  verifiedAt?: string;
  queueEntryTime?: string;
  timeInQueueMinutes?: number;
  capacityThresholdPercent?: number;

  // Assigned Branch Rider
  assignedRider?: AssignedRider;

  // Financials
  subtotal: number;
  deliveryFee: number;
  packagingFee: number;
  discount: number;
  totalAmount: number;

  // Items
  items: RainbowOrderItem[];
}

export type CartType = {
  image: string;
  title: string;
  color: string;
  size: string;
  quantity: number;
  item_price: number;
  tax: number;
  total: number;
};

export const StatusData: StateType[] = [];

export const RAINBOW_ORDERS: RainbowOrder[] = [];

// Backward-compatibility alias for OrderList
export const OrderList = RAINBOW_ORDERS.map(o => ({
  id: '#' + o.id,
  date: o.date,
  name: o.customer.name,
  priority: o.deliveryTimeType === 'ASAP' ? 'High' : 'Normal',
  amount: o.totalAmount,
  payment_status: o.paymentVerified ? 'Paid' : 'Unpaid',
  quantity: o.items.length,
  tracking_number: o.trackingId,
  order_status: o.status,
}));

export const cartData: CartType[] = [];

export interface RainbowOrderReturn {
  id: string; // e.g. 'RET-98234-01'
  orderId: string; // e.g. 'RH-98234'
  returnDate: string; // '06/Oct/2026 08:30 PM'
  orderDate: string; // '06/Oct/2026'
  branch: string; // 'Rainbow Cash & Carry - Valencia'
  branchCode: string; // 'VAL-01'
  customer: {
    name: string;
    phone: string;
    email: string;
    deliveryAddress: string;
    totalOrders?: number;
  };
  item: {
    itemId: string;
    name: string;
    image: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  };
  reason: 'Damaged or defective item' | 'Expired near shelf life' | 'Quality issue' | 'Wrong item delivered' | 'Missing seal / pack issue' | 'Missing item from package';
  customerNotes?: string;
  refundAmount: number; // e.g. 150
  refundChannel: 'Rainbow Wallet' | 'Original Payment (Cash/COD)' | 'Bank Account';
  status: 'Pending Review' | 'Approved & Refunded' | 'Rejected';
  moderatorNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export const RAINBOW_RETURNS: RainbowOrderReturn[] = [];

export interface RainbowOrderFeedback {
  id: string; // 'FB-88391'
  orderId: string; // 'RH-98234'
  customer: {
    name: string;
    phone: string;
    email?: string;
    totalOrders: number;
    avatar?: string;
  };
  branch: string;
  branchCode: string;
  date: string; // '14/Oct/2026 06:45 PM'
  rating: number; // 1 to 5
  feedbackType: 'Order & Delivery' | 'Product Quality' | 'Store Packaging' | 'App Experience';
  productMentioned?: string;
  comment: string;
  status: 'Pending Moderation' | 'Approved' | 'Rejected';
  displayOnStorefront: boolean;
  adminReply?: string;
  moderatorNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export const RAINBOW_FEEDBACK: RainbowOrderFeedback[] = [];
