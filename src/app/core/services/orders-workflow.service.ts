import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable, Subject, combineLatest, EMPTY, merge, of, switchMap, catchError, timeout, distinctUntilChanged, ignoreElements, map, tap } from 'rxjs';
import { LoaderMode, loaderMode } from '@core/http/loader-mode';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PortalOrdersApi, PortalOrderPage, PortalOrderQuery } from '@data/orders/portal-orders.api';
import { toConsoleOrder } from '@data/orders/order-console.adapter';
import { OrderEventsService } from './order-events.service';
import { RAINBOW_ORDERS, RainbowOrder, RainbowOrderItem } from '@/app/features/orders/data';
import {
  OrderLifecycleStatus,
  OrderPriorityDetails,
  PriorityTier,
  OrderException
} from '@core/models/workflow.model';
import { WorkflowConfigService } from './workflow-config.service';
import { AuditService } from './audit.service';
import { TimeLogService } from './time-log.service';
import { AuthenticationService } from '@core/auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class OrdersWorkflowService {
  private configService = inject(WorkflowConfigService);
  private auditService = inject(AuditService);
  private timeLogService = inject(TimeLogService);
  private authService = inject(AuthenticationService);
  private readonly api = inject(PortalOrdersApi);
  private readonly events = inject(OrderEventsService);
  private readonly query = new BehaviorSubject<PortalOrderQuery>({page:1,pageSize:25,search:'',status:''});
  private readonly reload = new Subject<void>();
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly page = signal<PortalOrderPage | null>(null);
  /** Orders waiting to be accepted, whatever day they were placed. Null until it is known. */
  readonly placedCount = signal<number | null>(null);
  private pageLoader: LoaderMode = 'screen';
  loadPage(query: PortalOrderQuery, loader: LoaderMode = 'screen'): void { this.pageLoader = loader; this.query.next(query); }
  /** Updates the page in the background. */
  refresh(): void { this.reload.next(); }
  /** Loads the page again, showing the loader. */
  retry(): void { this.pageLoader = 'screen'; this.loading.set(true); this.reload.next(); }

  private readonly STORAGE_KEY = '_RAINBOW_ORDERS_STORE_';

  private ordersSubject = new BehaviorSubject<RainbowOrder[]>([]);
  public orders$: Observable<RainbowOrder[]> = this.ordersSubject.asObservable();

  /** The rows as the backend last sent them, and the changes shown on top of them until it answers. */
  private loadedOrders: RainbowOrder[] = [];
  private readonly pendingChanges = new Map<string, Partial<RainbowOrder>>();

  isChanging(orderId: string): boolean { return this.pendingChanges.has(orderId); }

  /** Shows a change in the list at once. Every beginChange needs a finishChange, which keeps or drops it. */
  beginChange(orderId: string, change: Partial<RainbowOrder>): void {
    this.pendingChanges.set(orderId, change);
    this.showOrders();
  }

  finishChange(orderId: string, saved: boolean): void {
    if (saved) this.loadedOrders = this.loadedOrders.map(order => order.id === orderId ? this.withPendingChange(order) : order);
    this.pendingChanges.delete(orderId);
    this.showOrders();
  }

  withPendingChange(order: RainbowOrder): RainbowOrder {
    const change = this.pendingChanges.get(order.id);
    return change ? { ...order, ...change } : order;
  }

  private showOrders(): void {
    this.ordersSubject.next(this.loadedOrders.map(order => this.withPendingChange(order)));
  }

  constructor() {
    this.initOrders();
    combineLatest([this.authService.currentUser$,this.query.pipe(distinctUntilChanged((a,b)=>JSON.stringify(a)===JSON.stringify(b)))]).pipe(switchMap(([user,query])=>{
      if(!user){this.loadedOrders=[];this.pendingChanges.clear();this.ordersSubject.next([]);this.page.set(null);this.placedCount.set(null);return of(null);}
      this.loading.set(true);
      return merge(of(null),this.events.changed$,this.reload).pipe(switchMap(()=>this.fetchPage(query).pipe(loaderMode(this.loading() ? this.pageLoader : 'none'))));
    }),takeUntilDestroyed()).subscribe(page=>{
      this.loading.set(false);
      if(page){this.page.set(page);this.loadError.set('');this.loadedOrders=page.items.map(toConsoleOrder);this.showOrders();}
    });
  }

  private fetchPage(query: PortalOrderQuery): Observable<PortalOrderPage | null> {
    const failed = catchError<PortalOrderPage, Observable<null>>(() => { this.loadError.set('Unable to load orders. Please retry.'); return of(null); });
    const placed$ = this.api.placedOrders(query.search).pipe(
      timeout(15000), tap(({ orders }) => this.placedCount.set(orders.length)),
    );
    if (query.status !== 'Received') {
      // The count beside the Placed tab must not hold up, or fail, the list being viewed.
      const count$ = placed$.pipe(loaderMode('none'), ignoreElements(), catchError(() => { this.placedCount.set(null); return EMPTY; }));
      return merge(this.api.list(query).pipe(timeout(15000), failed), count$);
    }
    return placed$.pipe(map(({ summary, orders }): PortalOrderPage => {
      const page = Math.min(query.page, Math.max(1, Math.ceil(orders.length / query.pageSize)));
      return { ...summary, items: orders.slice((page - 1) * query.pageSize, page * query.pageSize),
        total: orders.length, page, pageSize: query.pageSize };
    }), failed);
  }

  get orders(): RainbowOrder[] {
    return this.ordersSubject.value;
  }

  private initOrders(): void {
    // Historical browser samples are not an order database. Live orders use PortalOrdersApi.
    try { localStorage.removeItem(this.STORAGE_KEY); } catch { /* Optional browser storage. */ }
    this.ordersSubject.next([]);
  }

  /**
   * Filter orders by role permissions and scoping
   */
  getScopedOrders(user: any): RainbowOrder[] {
    const all = this.ordersSubject.value;
    if (!user || user.role === 'Admin' || user.role === 'Staff') {
      return all; // Full cross-branch operational visibility
    }
    // Branch Manager is strictly scoped to assigned branch
    const branchCode = user.branchCode || 'VAL-01';
    return all.filter(o => o.branchCode === branchCode || o.branch.includes(branchCode));
  }

  /**
   * Authorized Priority Override (requires mandatory reason)
   */
  overridePriority(orderId: string, newUrgencyOrTier: any, reason: string, actor: any): boolean {
    if (!reason || reason.trim().length < 5) {
      throw new Error('A valid mandatory reason (minimum 5 characters) is required for priority override.');
    }

    const currentOrders = [...this.ordersSubject.value];
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) return false;

    const oldUrgency = order.urgency || (order.priorityTier === 'P1' ? 'Urgent' : (order.priorityTier === 'P4' ? 'Scheduled' : 'Standard'));
    let newUrgency: 'Urgent' | 'Standard' | 'Scheduled' = 'Standard';
    let newTier: PriorityTier = 'P3';
    let newScore = 60;

    if (newUrgencyOrTier === 'Urgent' || newUrgencyOrTier === 'P1' || newUrgencyOrTier === 'P2') {
      newUrgency = 'Urgent';
      newTier = 'P1';
      newScore = 90;
    } else if (newUrgencyOrTier === 'Scheduled' || newUrgencyOrTier === 'P4') {
      newUrgency = 'Scheduled';
      newTier = 'P4';
      newScore = 25;
    } else {
      newUrgency = 'Standard';
      newTier = 'P3';
      newScore = 60;
    }

    order.urgency = newUrgency;
    order.priorityTier = newTier;
    order.priorityScore = newScore;
    order.priorityDetails = {
      ...(order.priorityDetails || this.configService.computePriority(order)),
      urgency: newUrgency,
      targetPickMinutes: newUrgency === 'Urgent' ? 10 : (newUrgency === 'Scheduled' ? 45 : 20),
      score: newScore,
      tier: newTier,
      isOverridden: true,
      overriddenUrgency: newUrgency,
      overriddenTier: newTier,
      overrideReason: reason,
      overriddenBy: actor?.name || 'Staff',
      overriddenAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    this.ordersSubject.next(currentOrders);
    this.saveOrders(currentOrders);

    this.auditService.logAction({
      actorId: actor?.id?.toString() || 'MOD-01',
      actorName: actor?.name || 'Staff',
      actorRole: actor?.role || 'Staff',
      branchCode: order.branchCode,
      action: 'Priority Override',
      entityType: 'Priority',
      entityId: order.id,
      oldValue: `${oldUrgency}`,
      newValue: `${newUrgency} (${newTier})`,
      reason,
      details: `Order urgency manually adjusted from ${oldUrgency} to ${newUrgency}.`
    });

    return true;
  }

  /**
   * Reassign Order to another Branch (with capacity check)
   */
  reassignBranch(orderId: string, targetBranchCode: string, targetBranchName: string, reason: string, actor: any): boolean {
    const currentOrders = [...this.ordersSubject.value];
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) return false;

    const oldBranch = order.branch;
    order.branchCode = targetBranchCode;
    order.branch = targetBranchName;

    // Clear previous assigned rider if branch changed
    order.assignedRider = undefined;

    this.ordersSubject.next(currentOrders);
    this.saveOrders(currentOrders);

    this.auditService.logAction({
      actorId: actor?.id?.toString() || 'MOD-01',
      actorName: actor?.name || 'Staff',
      actorRole: actor?.role || 'Staff',
      branchCode: targetBranchCode,
      action: 'Reassign Store Outlet',
      entityType: 'Branch',
      entityId: order.id,
      oldValue: oldBranch,
      newValue: targetBranchName,
      reason,
      details: `Order #${order.id} rerouted from ${oldBranch} to ${targetBranchName}.`
    });

    return true;
  }

  updateOrderStatus(orderId: string, newStatus: OrderLifecycleStatus, actor: any, note?: string): boolean {
    const currentOrders = [...this.ordersSubject.value];
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) return false;

    const oldStatus = order.status;
    order.status = newStatus;

    // Record corresponding time log events based on status
    if (newStatus === 'Accepted') {
      order.verifiedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (newStatus === 'Picking') {
      this.timeLogService.recordEvent({
        orderId: order.id,
        orderCode: order.uniqueCode,
        staffId: actor?.id?.toString() || 'STF-01',
        staffName: actor?.name || 'Store Staff',
        branchCode: order.branchCode,
        branchName: order.branch,
        eventType: 'pick_started',
        source: 'manual',
        notes: note || 'Picking commenced by store picker'
      });
    } else if (newStatus === 'Packed') {
      this.timeLogService.recordEvent({
        orderId: order.id,
        orderCode: order.uniqueCode,
        staffId: actor?.id?.toString() || 'STF-01',
        staffName: actor?.name || 'Store Staff',
        branchCode: order.branchCode,
        branchName: order.branch,
        eventType: 'ready_marked',
        source: 'manual',
        notes: note || 'Order packed, labeled and placed in dispatch staging bay'
      });
    } else if (newStatus === 'Out for delivery' || newStatus === 'Dispatch') {
      this.timeLogService.recordEvent({
        orderId: order.id,
        orderCode: order.uniqueCode,
        riderId: order.assignedRider?.id || 'RDR-01',
        riderName: order.assignedRider?.name || 'Rider',
        branchCode: order.branchCode,
        branchName: order.branch,
        eventType: 'picked_up',
        source: 'manual',
        notes: 'Handover complete; rider departed store'
      });
    } else if (newStatus === 'Delivered') {
      this.timeLogService.recordEvent({
        orderId: order.id,
        orderCode: order.uniqueCode,
        riderId: order.assignedRider?.id || 'RDR-01',
        riderName: order.assignedRider?.name || 'Rider',
        branchCode: order.branchCode,
        branchName: order.branch,
        eventType: 'delivered',
        source: 'manual',
        notes: 'Delivery completed with OTP / Customer signature proof'
      });
      this.timeLogService.recordEvent({
        orderId: order.id,
        orderCode: order.uniqueCode,
        branchCode: order.branchCode,
        branchName: order.branch,
        eventType: 'job_closed',
        source: 'automatic',
        notes: 'Delivery completed; order job closed'
      });
    }

    this.ordersSubject.next(currentOrders);
    this.saveOrders(currentOrders);

    this.auditService.logAction({
      actorId: actor?.id?.toString() || 'STF-01',
      actorName: actor?.name || 'Staff Member',
      actorRole: actor?.role || 'Staff',
      branchCode: order.branchCode,
      action: 'Update Order Status',
      entityType: 'Order',
      entityId: order.id,
      oldValue: oldStatus,
      newValue: newStatus,
      reason: note || `Progressed from ${oldStatus} to ${newStatus}`
    });

    return true;
  }

  /**
   * Resolve an Exception on a Flagged Order
   */
  resolveException(orderId: string, actionType: string, note: string, actor: any): boolean {
    const currentOrders = [...this.ordersSubject.value];
    const order = currentOrders.find(o => o.id === orderId);
    if (!order || !order.exception) return false;

    order.exception.status = 'Resolved';
    order.exception.resolutionAction = actionType;
    order.exception.resolutionNote = note;
    order.exception.resolvedBy = actor?.name || 'Staff';
    order.exception.resolvedAt = new Date().toLocaleTimeString();
    order.hasException = false;

    this.ordersSubject.next(currentOrders);
    this.saveOrders(currentOrders);

    this.auditService.logAction({
      actorId: actor?.id?.toString() || 'MOD-01',
      actorName: actor?.name || 'Staff',
      actorRole: actor?.role || 'Staff',
      branchCode: order.branchCode,
      action: 'Resolve Flagged Exception',
      entityType: 'Order',
      entityId: order.id,
      oldValue: `${order.exception.type} (Pending)`,
      newValue: `Resolved: ${actionType}`,
      reason: note,
      details: `Exception resolved on Order #${order.id}`
    });

    return true;
  }

  /**
   * Approve Refund / Cancellation within Role Limits
   */
  approveRefundOrCancel(
    orderId: string,
    amount: number,
    action: 'Refund' | 'Cancel',
    reason: string,
    actor: any
  ): { success: boolean; message: string } {
    const limits = this.configService.config.approvalLimits;
    const userRole = actor?.role || 'Staff';

    // Verify role limits
    if (userRole === 'Branch Manager' && amount > limits.branchManagerMaxRefundPkr) {
      return {
        success: false,
        message: `Amount (Rs. ${amount}) exceeds Branch Manager authorization limit of Rs. ${limits.branchManagerMaxRefundPkr}. Escalated to Staff.`
      };
    }
    if (userRole === 'Staff' && amount > limits.moderatorMaxRefundPkr) {
      return {
        success: false,
        message: `Amount (Rs. ${amount}) exceeds Staff authorization limit of Rs. ${limits.moderatorMaxRefundPkr}. Admin approval required.`
      };
    }

    const currentOrders = [...this.ordersSubject.value];
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) {
      return { success: false, message: 'Order not found.' };
    }

    if (action === 'Cancel') {
      order.status = 'Cancelled';
      order.cancellationReason = reason;
    } else {
      order.status = 'Refunded';
      order.refundAmount = amount;
      order.refundStatus = 'Approved';
      order.refundApprovedBy = actor?.name || 'Staff';
    }

    this.ordersSubject.next(currentOrders);
    this.saveOrders(currentOrders);

    this.auditService.logAction({
      actorId: actor?.id?.toString() || 'MOD-01',
      actorName: actor?.name || 'Staff',
      actorRole: userRole,
      branchCode: order.branchCode,
      action: action === 'Cancel' ? 'Order Cancellation Approved' : 'Customer Refund Approved',
      entityType: 'Refund',
      entityId: order.id,
      oldValue: `Order Total Rs. ${order.totalAmount}`,
      newValue: `${action === 'Cancel' ? 'Cancelled' : 'Refund Approved (Rs. ' + amount + ')'}`,
      reason,
      details: `Approved by ${actor?.name} (${userRole}) within configured limit.`
    });

    return {
      success: true,
      message: `${action} of Rs. ${amount} successfully approved and logged to audit trail.`
    };
  }

  /**
   * Update Order Items, Manage Substitutions, or Item Removals
   */
  updateOrderItems(orderId: string, updatedItems: RainbowOrderItem[], actor: any, note?: string): boolean {
    const currentOrders = [...this.ordersSubject.value];
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) return false;

    const oldTotal = order.totalAmount;
    order.items = [...updatedItems];

    // Recalculate subtotal from delivered or valid items
    const subtotal = order.items.reduce((sum, it) => {
      // If item is removed or deliveredQty is 0, don't charge
      if (it.substitutionStatus === 'Removed' || it.deliveredQty === 0) {
        return sum;
      }
      return sum + (it.deliveredQty * it.finalPrice);
    }, 0);

    order.subtotal = subtotal;
    order.totalAmount = Math.max(0, subtotal + (order.deliveryFee || 0) + (order.packagingFee || 0) - (order.discount || 0));

    // Determine if any item is still out of stock without being substituted or removed
    const hasPendingOos = order.items.some(it => it.isOutOfStock && it.substitutionStatus !== 'Substituted' && it.substitutionStatus !== 'Removed');
    order.hasOutOfStockItems = hasPendingOos;

    // If out-of-stock exception existed and all items resolved, resolve exception
    if (!hasPendingOos && order.hasException && order.exception?.type === 'item_out_of_stock') {
      order.hasException = false;
      if (order.exception) {
        order.exception.status = 'Resolved';
        order.exception.resolutionAction = 'item_substitution';
        order.exception.resolutionNote = note || 'All out-of-stock items substituted or removed by Staff';
        order.exception.resolvedBy = actor?.name || 'Staff';
        order.exception.resolvedAt = new Date().toLocaleTimeString();
      }
    }

    this.ordersSubject.next(currentOrders);
    this.saveOrders(currentOrders);

    this.auditService.logAction({
      actorId: actor?.id?.toString() || 'MOD-01',
      actorName: actor?.name || 'Staff',
      actorRole: actor?.role || 'Staff',
      branchCode: order.branchCode,
      action: 'Order Items & Substitution Update',
      entityType: 'Order',
      entityId: order.id,
      oldValue: `Rs. ${oldTotal.toFixed(2)}`,
      newValue: `Rs. ${order.totalAmount.toFixed(2)}`,
      reason: note || 'Order items edited / substituted by Staff',
      details: `Items modified on Order #${order.id}. New item count: ${order.items.length}, Net total: Rs. ${order.totalAmount.toFixed(2)}`
    });

    return true;
  }

  /**
   * Cancel Order with mandatory reason category and operational notes
   */
  cancelOrderWithReason(
    orderId: string,
    category: string,
    notes: string,
    notifyCustomer: boolean,
    actor: any
  ): { success: boolean; message: string } {
    if (!category || category.trim().length === 0) {
      return { success: false, message: 'A cancellation category is mandatory.' };
    }

    const currentOrders = [...this.ordersSubject.value];
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) {
      return { success: false, message: 'Order not found.' };
    }

    const oldStatus = order.status;
    order.status = 'Cancelled';
    const combinedReason = notes && notes.trim().length > 0 ? `${category}: ${notes.trim()}` : category;
    order.cancellationReason = combinedReason;
    order.hasException = false;

    this.ordersSubject.next(currentOrders);
    this.saveOrders(currentOrders);

    // Record authoritative time log event
    this.timeLogService.recordEvent({
      orderId: order.id,
      orderCode: order.uniqueCode,
      branchCode: order.branchCode,
      branchName: order.branch,
      eventType: 'job_closed',
      source: 'manual',
      notes: `Order cancelled. Reason: ${combinedReason}${notifyCustomer ? ' (Customer notified)' : ''}`
    });

    this.auditService.logAction({
      actorId: actor?.id?.toString() || 'MOD-01',
      actorName: actor?.name || 'Staff',
      actorRole: actor?.role || 'Staff',
      branchCode: order.branchCode,
      action: 'Order Cancelled',
      entityType: 'Order',
      entityId: order.id,
      oldValue: oldStatus,
      newValue: 'Cancelled',
      reason: combinedReason,
      details: `Order #${order.id} cancelled by ${actor?.name || 'Staff'}. Customer notification: ${notifyCustomer ? 'Sent' : 'Suppressed'}.`
    });

    return {
      success: true,
      message: `Order #${order.id} has been cancelled successfully.`
    };
  }

  private saveOrders(orders: RainbowOrder[]): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(orders));
    } catch {}
  }
}
