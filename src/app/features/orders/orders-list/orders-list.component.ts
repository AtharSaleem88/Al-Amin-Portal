import { PortalTooltipModule } from '@shared/ui/portal-tooltip.module';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CdnImageComponent } from '@shared/media/cdn-image.component';
import { ActivatedRoute } from '@angular/router';
import { OrderCatalogProduct, OrderLineEdit, PortalOrdersApi } from '@data/orders/portal-orders.api';
import { OrderApi, PortalRider, isRiderActive, isRiderAvailable } from '@data/orders/order.api';
import { toConsoleOrder } from '@data/orders/order-console.adapter';
import { OrderEventsService } from '@core/services/order-events.service';
import { showFeedback, showFailure } from '@shared/utils/save-alert';
import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject, DestroyRef, ViewChild, TemplateRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbDropdownModule, NgbModal, NgbModalModule, NgbModalRef, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { RainbowOrder, RainbowOrderItem, SpecificReplacementChoice } from '../data';
import { ProductList, ProductType } from '../../products/data';
import Swal from 'sweetalert2';
import { AuthenticationService } from '@core/auth/auth.service';
import { OrdersWorkflowService } from '@core/services/orders-workflow.service';
import { WorkflowConfigService } from '@core/services/workflow-config.service';
import { TimeLogService, DerivedProductivityMetrics } from '@core/services/time-log.service';
import { AuditService } from '@core/services/audit.service';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';
import {
  OrderLifecycleStatus,
  PriorityTier,
  OrderException,
  TimeLogRecord
} from '@core/models/workflow.model';
import { EMPTY, Observable, Subject, catchError, of, switchMap, timer } from 'rxjs';
import { LoaderMode, loaderMode } from '@core/http/loader-mode';

type OrderTab = 'Accepted' | 'AssignedToRider' | 'Completed' | 'Cancelled';

@Component({
  selector: 'app-orders-list',
  standalone: true,
  imports: [CdnImageComponent, CommonModule, FormsModule, DecimalPipe, NgbDropdownModule, NgbPaginationModule, NgbModalModule, PortalTooltipModule, ThemedNativeSelectDirective],
  templateUrl: './orders-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [`
    .order-view-panel {
      height: 100%;
      padding: 1rem;
      border: 1px solid #ebe5f1;
      border-radius: .75rem;
      background: #fbf9fc;
    }

    .order-view-totals {
      width: min(100%, 23rem);
      margin-inline-start: auto;
      padding: 1rem;
      border: 1px solid #ebe5f1;
      border-radius: .75rem;
    }

    .order-view-totals dd { text-align: end; }

    .order-detail-fields {
      display: grid;
      grid-template-columns: minmax(7rem, max-content) minmax(0, 1fr);
      gap: .35rem .75rem;
      margin-bottom: 0;
    }

    .order-detail-fields dd {
      margin: 0;
      overflow-wrap: anywhere;
    }

    .font-jost {
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    /* Console Container Card */
    .cat-main-card {
      border: 1px solid #EBE5F1;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04);
      background: #ffffff;
      overflow: hidden;
    }

    /* KPI Metrics Cards */
    .cat-metric-card {
      border: 1px solid #EBE5F1;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04);
      background: #ffffff;
      padding: 16px 18px;
      height: 100%;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 16px rgba(41, 14, 40, 0.08);
        border-color: #DAD0E6;
      }
    }
    .cat-metric-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }

    /* Segmented Controls for Status Tabs */
    .filter-segmented-control {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: #F6F3F9;
      padding: 4px;
      border-radius: 8px;
      border: 1px solid #EBE5F1;
    }
    .segment-btn {
      padding: 5px 12px;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: #836999;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;

      &:hover:not(.active) {
        color: #290E28;
        background: rgba(255, 255, 255, 0.6);
      }

      &.active {
        background: #ffffff;
        color: #53174D;
        box-shadow: 0 1px 3px rgba(41, 14, 40, 0.08);
      }
    }
    .count-pill {
      font-size: 11px;
      padding: 1px 7px;
      border-radius: 10px;
      background: #EBE5F1;
      color: #654A73;
      font-weight: 600;

      .active & {
        background: #F4F1F7;
        color: #53174D;
      }
    }

    /* Search Box Wrapper */
    .search-box-wrapper {
      position: relative;
      min-width: 250px;
      max-width: 320px;

      .search-icon {
        position: absolute;
        left: 11px;
        top: 50%;
        transform: translateY(-50%);
        color: #AE98C8;
        font-size: 15px;
        pointer-events: none;
      }

      .search-input {
        padding-left: 32px;
        padding-right: 30px;
        height: 34px;
        border-radius: 7px;
        border: 1px solid #DAD0E6;
        font-size: 12.5px;
        color: #290E28;
        background: #ffffff;
        transition: all 0.15s ease;

        &:focus {
          border-color: #53174D;
          box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.1);
        }
      }

      .clear-search-btn {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        border: none;
        background: transparent;
        color: #AE98C8;
        padding: 0;
        cursor: pointer;
        display: flex;
        align-items: center;
        font-size: 14px;

        &:hover {
          color: #654A73;
        }
      }
    }

    /* Secondary Filter Strip */
    .filter-bar-strip {
      background: #FBFAFD;
      border-top: 1px solid #F6F3F9;
      padding: 10px 16px;
    }
    .filter-control-wrap {
      display: inline-flex;
      align-items: center;
      gap: 7px;

      .filter-title {
        font-size: 11.5px;
        font-weight: 600;
        color: #836999;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        white-space: nowrap;
      }

      .filter-dropdown {
        height: 32px;
        border-radius: 6px;
        border: 1px solid #DAD0E6;
        font-size: 12px;
        font-weight: 500;
        color: #391E3D;
        background-color: #ffffff;
        padding: 4px 10px;
        cursor: pointer;

        &:focus {
          border-color: #53174D;
          box-shadow: 0 0 0 2px rgba(83, 23, 77, 0.1);
        }
      }
    }

    /* Table Styles */
    .table-clean {
      th {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        color: #654A73;
        background: #FBFAFC;
        border-bottom: 1px solid #EBE5F1;
        padding: 11px 16px;
        user-select: none;
      }
      td {
        padding: 12px 16px;
        font-size: 13px;
        border-bottom: 1px solid #F6F3F9;
        vertical-align: middle;
      }
      tbody tr {
        transition: background-color 0.15s ease;
        &:hover {
          background-color: #FBFAFC;
        }
      }
    }

    /* Status Badge & Hover Color Protection */
    .status-badge {
      font-weight: 600;
      transition: all 0.15s ease-in-out;
      cursor: default;
      display: inline-block;
      user-select: none;

      /* Never hide or wash out status badge text on hover */
      &:hover {
        opacity: 0.96;
      }

      &.bg-warning-subtle,
      &.bg-warning-subtle:hover {
        background-color: #FEF5EA !important;
        color: #844C26 !important;
        border-color: #FCDCB0 !important;
      }

      &.bg-primary-subtle,
      &.bg-primary-subtle:hover {
        background-color: #EBE5F1 !important;
        color: #53174D !important;
        border-color: #DAD0E5 !important;
      }

      &.bg-info-subtle,
      &.bg-info-subtle:hover {
        background-color: #F1EEF6 !important;
        color: #81567D !important;
        border-color: #E4DCEC !important;
      }

      &.bg-indigo-subtle,
      &.bg-indigo-subtle:hover {
        background-color: #EEEAF3 !important;
        color: #6A3765 !important;
        border-color: #E0D7EA !important;
      }

      &.bg-teal-subtle,
      &.bg-teal-subtle:hover {
        background-color: #F4F0F7 !important;
        color: #865C82 !important;
        border-color: #E9E3F0 !important;
      }

      &.bg-info,
      &.bg-info:hover {
        background-color: #8D73A6 !important;
        color: #ffffff !important;
      }

      &.bg-success,
      &.bg-success:hover {
        background-color: #9D82BA !important;
        color: #ffffff !important;
      }

      &.bg-danger,
      &.bg-danger:hover {
        background-color: #8D6589 !important;
        color: #ffffff !important;
      }

      &.bg-secondary-subtle,
      &.bg-secondary-subtle:hover {
        background-color: #F6F3F9 !important;
        color: #654A73 !important;
        border-color: #EBE5F1 !important;
      }
    }

    /* Action Buttons */
    .cat-action-btn {
      width: 30px;
      height: 30px;
      border-radius: 6px;
      border: 1px solid #EBE5F1;
      background: #ffffff;
      color: #836999;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
      text-decoration: none;

      &:hover {
        background: #F6F3F9;
        color: #53174D;
        border-color: #DAD0E6;
      }

      &.btn-delete:hover {
        background: #F6F3F9;
        color: #53174D;
        border-color: #C9B6C7;
      }
    }

    /* Form Controls */
    .form-control-sleek {
      border: 1px solid #DAD0E6;
      border-radius: 7px;
      font-size: 12.5px;
      color: #290E28;
      transition: all 0.15s ease;

      &:focus {
        border-color: #53174D;
        box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.1);
      }
    }

    .order-details-body {
      line-height: 1.5;

      .badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 7px;
        line-height: 1.3;
      }

      .btn {
        white-space: nowrap;
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;

        :is(iconify-icon, .portal-icon) {
          flex-shrink: 0 !important;
        }
      }
    }

    .order-items-table {
      min-width: 640px;

      td { padding-top: 14px; padding-bottom: 14px; }
      td:not(:first-child) { white-space: nowrap; }
    }

    .order-totals {
      width: 300px;
      max-width: 100%;
      > div { gap: 20px; }
    }

    .order-details-footer {
      justify-content: space-between !important;
      .btn {
        white-space: nowrap;
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;

        :is(iconify-icon, .portal-icon) {
          flex-shrink: 0 !important;
        }
      }
    }

    .rider-initial {
      display: grid;
      flex: 0 0 2.5rem;
      height: 2.5rem;
      place-items: center;
      border: 1px solid #ebe5f1;
      border-radius: .75rem;
      background: #fbf9fc;
      font-weight: 600;
    }

    .rider-contact { min-width: 0; overflow-wrap: anywhere; }

    .rider-search {
      flex: 1 1 240px;
      min-width: 220px;
      max-width: 300px;
    }

    @media (max-width: 575.98px) {
      .rider-search { max-width: none; min-width: 0; }
    }

    /* Modal Button Styles */
    .btn-modal-cancel {
      padding: 7px 15px;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 7px;
      border: 1px solid #DAD0E6;
      background: #ffffff;
      color: #654A73;
      cursor: pointer;
      transition: all 0.15s ease;
      &:hover {
        background: #FBFAFC;
        color: #290E28;
      }
    }

    .btn-modal-primary {
      padding: 7px 16px;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 7px;
      border: 1px solid #53174D;
      background: #53174D;
      color: #ffffff;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
      box-shadow: 0 1px 2px rgba(83, 23, 77, 0.2);
      &:hover {
        background: #561A50;
        border-color: #561A50;
      }
    }

    /* Responsive Child Rows (Mobile / Small Screens) */
    .cat-row {
      transition: background-color 0.15s ease;
      cursor: default;
      &:hover {
        background-color: #FBFAFC;
      }
    }

    .dtr-control-col {
      width: 36px;
      min-width: 36px;
      padding: 8px 6px !important;
      text-align: center;
      vertical-align: middle;
    }

    .dtr-control-btn {
      background: transparent;
      border: none;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      line-height: 1;
      border-radius: 50%;
      transition: transform 0.15s ease;

      :is(iconify-icon, .portal-icon) {
        font-size: 19px;
        display: block;
      }

      &:hover {
        transform: scale(1.12);
      }

      &:focus {
        outline: none;
      }
    }

    .dtr-child-row {
      background: #ffffff;

      td {
        padding: 0 !important;
        border: none !important;
      }
    }

    .dtr-child-box {
      background: #ffffff;
      border-bottom: 2px solid #EBE5F1;
      box-shadow: inset 0 1px 3px rgba(41, 14, 40, 0.02);
    }

    .dtr-child-table {
      width: 100%;
      border-collapse: collapse;

      tr {
        border-bottom: 1px solid #F6F3F9;
        &:last-child {
          border-bottom: none;
        }
      }

      .dtr-child-title {
        width: 30%;
        min-width: 90px;
        padding: 8px 10px !important;
        font-size: 11.5px !important;
        font-weight: 600;
        color: #654A73;
        background: #FBFAFC;
        border-right: 1px solid #F6F3F9;
        vertical-align: middle;
        white-space: normal !important;
        text-transform: none !important;
        letter-spacing: normal !important;
        line-height: 1.3 !important;
      }

      .dtr-child-data {
        padding: 8px 10px !important;
        font-size: 12px !important;
        color: #391E3D;
        vertical-align: middle;
        background: #ffffff;
        word-break: break-word;
        line-height: 1.4 !important;
      }
    }

    .toolbar-search-group {
      margin-left: auto;
    }

    @media (max-width: 767.98px) {
      .toolbar-search-group {
        width: 100%;
        margin-left: 0 !important;
        display: flex;
        align-items: center;

        .search-box-wrapper {
          flex: 1 1 auto;
          min-width: 0;
          max-width: none;
        }

        .page-select-input {
          width: 85px;
          min-width: 85px;
          padding-left: 6px;
          padding-right: 20px;
          font-size: 11.5px;
        }
      }

      .filter-segmented-control {
        width: 100%;
        display: flex;

        .segment-btn {
          flex: 1;
          justify-content: center;
          padding: 5px 6px;
          font-size: 11.5px;
          gap: 4px;

          .count-pill {
            font-size: 10px;
            padding: 1px 5px;
          }
        }
      }

      .filter-bar-strip {
        padding: 8px 10px;

        .filter-control-wrap {
          width: 100%;
          .filter-dropdown {
            width: 100%;
            min-width: 0 !important;
          }
        }
      }

      .table-clean th {
        font-size: 11px;
        padding: 9px 10px;
      }
      .table-clean td {
        padding: 9px 10px;
        font-size: 12.5px;
      }

      tbody tr.cat-row:nth-of-type(odd) {
        background-color: #FBFAFD;
      }
    }
  `]
})
export class OrdersListComponent implements OnInit {
  private readonly destroy = inject(DestroyRef);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly api = inject(PortalOrdersApi);
  private readonly orderApi = inject(OrderApi);
  private readonly route = inject(ActivatedRoute);
  private readonly events = inject(OrderEventsService);
  /** True while the order editor is loading. */
  loadingEditor = false;
  private orderDetailsRef?: NgbModalRef;
  lineDraft: (OrderLineEdit & { name: string; unitPrice: number; image?: string })[] = [];
  private editedOrder: RainbowOrder | null = null;
  private editOrderContent?: TemplateRef<unknown>;
  catalogQuery = '';
  catalogResults: OrderCatalogProduct[] = [];
  catalogLoading = false;
  catalogSearched = false;
  catalogError = '';
  /** The product added last in the order editor, and whether the order already had it. */
  lastAdded: { productId: string; again: boolean } | null = null;
  get lastAddedLine() { return this.lineDraft.find(line => line.productId === this.lastAdded?.productId); }
  orderQuantity(productId: string): number {
    return this.lineDraft.reduce((total, line) => total + (line.productId === productId ? Number(line.quantity) || 0 : 0), 0);
  }
  /** Each new search, or an empty one, drops the search before it. */
  private readonly catalogSearches = new Subject<{ query: string; delay: number }>();
  searchedBarcode = '';
  lineOrderNo = '';
  /** Why the last save of these items failed. */
  lineError = '';
  /** Saved with the order. Editing items never changes these; the API works out the total the same way. */
  lineCharges = { delivery: 0, bag: 0, tip: 0, tax: 0, discount: 0 };
  get lineSubtotal(): number {
    return this.lineDraft.reduce((total, line) => total + (Number(line.quantity) || 0) * line.unitPrice, 0);
  }
  get lineTotal(): number {
    const { delivery, bag, tip, tax, discount } = this.lineCharges;
    return Math.max(0, this.lineSubtotal + delivery + bag + tip + tax - discount);
  }
  @ViewChild('orderDetailsModal', {static:true}) orderDetailsTemplate!:TemplateRef<unknown>;
  get totalMatching() { return this.workflowService.page()?.total || 0; }
  loadOrders(loader:LoaderMode='screen'){this.workflowService.loadPage({page:this.currentPage,pageSize:this.pageSize,search:this.searchTerm,status:this.selectedStatus==='all'?'':this.selectedStatus},loader);}
  title = 'Customer Orders & Dispatch Console';
  orders: RainbowOrder[] = [];

  // Responsive row expand state (mobile child rows)
  expandedRowIds = new Set<string>();

  toggleRowExpand(id: string): void {
    if (this.expandedRowIds.has(id)) {
      this.expandedRowIds.delete(id);
    } else {
      this.expandedRowIds.add(id);
    }
  }

  isRowExpanded(id: string): boolean {
    return this.expandedRowIds.has(id);
  }

  authService = inject(AuthenticationService);
  currentUser = this.authService.user;
  workflowService = inject(OrdersWorkflowService);
  configService = inject(WorkflowConfigService);
  timeLogService = inject(TimeLogService);
  auditService = inject(AuditService);

  // Filter Dropdown States
  selectedBranch: string = 'all';
  selectedStatus: string = 'all';
  selectedPaymentType: string = 'all';
  selectedDeviceType: string = 'all';
  selectedDatePreset: string = 'today';
  searchTerm: string = '';

  // Pagination
  pageSize: number = 25;
  currentPage: number = 1;

  // Active Selected Order for View Modal
  selectedOrder: RainbowOrder | null = null;
  copyFeedback: boolean = false;

  // Rider Assignment State
  riders: PortalRider[] = [];
  ridersLoading: boolean = false;
  ridersLoadError: string = '';
  targetOrderForAssignment: RainbowOrder | null = null;
  riderSearchTerm: string = '';
  riderFilterTab: 'available' | 'all' = 'available';
  activeAssignModalRef: any = null;

  // Priority Override State
  targetOrderForPriority: RainbowOrder | null = null;
  selectedOverrideUrgency: 'Urgent' | 'Standard' | 'Scheduled' = 'Urgent';
  overrideCustomNote: string = '';
  overrideReason: string = '';
  overrideError: string | null = null;
  activePriorityModalRef: any = null;

  // Flagged Exception Review State
  targetOrderForException: RainbowOrder | null = null;
  selectedResolutionAction: string = 'widen_rider_radius';
  exceptionResolutionNote: string = '';
  activeExceptionModalRef: any = null;

  // Refund & Cancellation Dialog State
  targetOrderForRefund: RainbowOrder | null = null;
  refundAmount: number = 0;
  refundReason: string = '';
  refundActionType: 'Refund' | 'Cancel' = 'Refund';
  refundError: string | null = null;
  activeRefundModalRef: any = null;

  targetOrderForCompletion: RainbowOrder | null = null;

  // Dedicated Cancellation with Mandatory Reason
  targetOrderForCancel: RainbowOrder | null = null;
  cancelReasonCategory: string = 'Item out of stock / Customer rejected substitution';
  cancelReasonNotes: string = '';
  cancelError: string | null = null;
  private activeCancelModalRef?: NgbModalRef;

  cancellationCategories: string[] = [
    'Item out of stock / Customer rejected substitution',
    'Customer requested cancellation via phone/app',
    'Customer unreachable (Call attempt failed)',
    'Delivery address outside store service radius',
    'Payment authorization / Fraud security hold',
    'Store branch capacity overload (All pickers busy)',
    'Operational delay / No delivery rider available',
    'Other operational reason'
  ];

  // Staff Order Items & Substitutions Edit State
  selectedOrderForEdit: RainbowOrder | null = null;
  editableItems: RainbowOrderItem[] = [];
  editOrderNotes: string = '';
  activeEditModalRef: any = null;
  customSubName: { [key: number]: string } = {};
  customSubPrice: { [key: number]: number } = {};

  // Suggested substitutes dictionary for retail items
  suggestedSubstitutes: { [key: string]: SpecificReplacementChoice[] } = {};

  branches: { id: string; name: string }[] = [{id:'all',name:'Al-Amin Hypermart'}];

  constructor(private modalService: NgbModal) {}

  ngOnInit(): void {
    this.loadOrders();
    this.catalogSearches.pipe(
      switchMap(({ query, delay }) => !query ? EMPTY : (delay ? timer(delay) : of(0)).pipe(
        switchMap(() => this.api.searchCatalog(query).pipe(loaderMode('none'))),
        catchError(() => of(null)),
      )),
      takeUntilDestroyed(this.destroy),
    ).subscribe(result => {
      this.catalogLoading = false;
      this.catalogSearched = !!result;
      this.catalogResults = result?.data ?? [];
      this.catalogError = result ? '' : 'Unable to search the product catalog. Press Enter to try again.';
      this.changes.markForCheck();
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroy)).subscribe(params=>{
      const id=params.get('order');if(id&&/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id))
        this.api.detail(id).pipe(takeUntilDestroyed(this.destroy)).subscribe({next:order=>{const opened=toConsoleOrder(order);if(opened.status==='Placed'&&this.selectedStatus!=='Received')this.setStatusTab('Received');this.openOrderModal(opened,this.orderDetailsTemplate);this.changes.markForCheck();},error:()=>showFeedback('Unable to load this order.','error')});
    });
    this.events.changed$.pipe(takeUntilDestroyed(this.destroy)).subscribe(()=>{
      const selected=this.selectedOrder;if(!selected)return;
      this.api.detail(selected.id).pipe(loaderMode('none'),takeUntilDestroyed(this.destroy)).subscribe({next:order=>{if(this.selectedOrder?.id===order.id)this.selectedOrder=this.workflowService.withPendingChange(toConsoleOrder(order));this.changes.markForCheck();},error:()=>{}});
    });
    this.applyRoleBranchScoping(this.authService.user);

    this.authService.currentUser$.pipe(takeUntilDestroyed(this.destroy)).subscribe((user: any) => {
      this.currentUser = user;
      this.applyRoleBranchScoping(user);
    });

    this.workflowService.orders$.pipe(takeUntilDestroyed(this.destroy)).subscribe((updatedOrders) => {
      this.orders = updatedOrders;
      this.currentPage=this.workflowService.page()?.page || this.currentPage;
      this.changes.markForCheck();
      if (this.selectedOrder) {
        const refreshed = updatedOrders.find(o => o.id === this.selectedOrder!.id);
        if (refreshed) {
          this.selectedOrder = refreshed;
        }
      }
    });
  }

  applyRoleBranchScoping(user: any) {
    if (user?.role === 'Branch Manager') {
      this.selectedBranch = user.branchCode || 'VAL-01';
    } else {
      // Admin and Staff have cross-branch operational access
      if (!this.selectedBranch || this.isBranchLocked) {
        this.selectedBranch = 'all';
      }
    }
  }

  get isBranchLocked(): boolean {
    return false;
  }

  get currentBranchDisplayName(): string {
    if (this.isBranchLocked) {
      return this.currentUser?.branchName || 'Rainbow Cash & Carry - Valencia';
    }
    const found = this.branches.find(b => b.id === this.selectedBranch);
    return found ? found.name : 'Consolidated (All Branches)';
  }

  get statusCounts(){const p=this.workflowService.page();return {all:p?.totalOrders||0,received:this.workflowService.placedCount()??p?.received??0,pending:p?.pending||0,modified:p?.modified||0,accepted:p?.accepted??p?.active??0,dispatch:p?.dispatched||0,delivered:p?.completed||0,rejected:p?.cancelled||0};}

  get currentStartIndex(){return this.totalMatching?(this.currentPage-1)*this.pageSize+1:0;}

  get currentEndIndex(){return Math.min(this.currentPage*this.pageSize,this.totalMatching);}

  onPageSizeChange(size:any){this.pageSize=Number(size);this.currentPage=1;this.loadOrders();}

  onSearchChange(){this.currentPage=1;this.loadOrders('corner');}

  clearSearch(){this.searchTerm='';this.currentPage=1;this.loadOrders();}

  get filteredOrders():RainbowOrder[]{return this.orders;}

  get paginatedOrders():RainbowOrder[]{return this.orders;}

  setStatusTab(status:string,loader:LoaderMode='screen'){this.selectedStatus=status;this.currentPage=1;this.loadOrders(loader);}

  resetFilters(){this.selectedBranch='all';this.selectedStatus='all';this.searchTerm='';this.currentPage=1;this.loadOrders();
    // Without filters to clear, the same page is loaded again.
    if(!this.workflowService.loading())this.workflowService.retry();}

  openOrderModal(order: RainbowOrder, content: any) {
    this.selectedOrder = order;
    this.copyFeedback = false;
    const ref = this.modalService.open(content, { size: 'xl', centered: true, scrollable: true });
    this.orderDetailsRef = ref;
    void ref.result.then(() => this.clearOrderDetailsRef(ref), () => this.clearOrderDetailsRef(ref));
    this.loadSelectedOrder(order.id);
  }

  private clearOrderDetailsRef(ref: NgbModalRef): void {
    if (this.orderDetailsRef === ref) this.orderDetailsRef = undefined;
  }

  showOrderActions(tab: 'Received' | 'Accepted' | 'AssignedToRider'): boolean {
    return this.selectedStatus === tab || this.selectedStatus === 'Pending';
  }

  isChanging(order: RainbowOrder): boolean {
    return this.workflowService.isChanging(order.id);
  }

  /**
   * Closes the order's popups and shows its new status at once, then saves it. If the backend refuses, the old status
   * comes back. The request is not cancelled when staff leave this page, because they have already seen it as done.
   */
  private changeOrder(order: RainbowOrder, change: Partial<RainbowOrder>, request: Observable<unknown>,
    tab: OrderTab, failure: { title: string; shown?: (reason: string) => boolean }): void {
    if (this.isChanging(order)) return;
    const startedOn = this.selectedStatus;
    if (this.selectedOrder?.id === order.id) {
      this.orderDetailsRef?.close();
      this.selectedOrder = null;
    }
    this.workflowService.beginChange(order.id, change);
    // The loader covers the page only until the server answers. The list then updates behind it.
    request.pipe(loaderMode('screen')).subscribe({
      next: () => {
        this.workflowService.finishChange(order.id, true);
        this.afterOrderChange(order, startedOn, tab);
      },
      error: response => {
        this.workflowService.finishChange(order.id, false);
        this.afterOrderChange(order, startedOn);
        const reason = response?.error?.message || response?.error?.title || 'The store server did not confirm the change. Check the order and try again.';
        if (!failure.shown?.(reason)) showFailure(failure.title, reason);
      },
    });
  }

  /** Follows a saved order to its new tab, unless staff have moved to another tab or opened another order since. */
  private afterOrderChange(order: RainbowOrder, startedOn: string, tab?: OrderTab): void {
    if (this.destroy.destroyed) {
      this.workflowService.refresh();
      return;
    }
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Karachi' });
    const orderDay = order.orderDate?.slice(0, 10);
    const destination = (tab === 'Accepted' || tab === 'AssignedToRider') && orderDay && orderDay < today ? 'Pending' : tab;
    if (!destination || this.selectedStatus !== startedOn || this.modalService.hasOpenModals() ||
        (this.selectedStatus === destination && this.currentPage === 1)) {
      this.workflowService.refresh();
    } else {
      this.setStatusTab(destination, 'none');
    }
    this.loadSelectedOrder(order.id);
    this.changes.markForCheck();
  }

  updateStatus(order: RainbowOrder, status: string): void {
    if (!['Confirmed', 'Accepted'].includes(status)) {
      showFeedback('This stage requires the corresponding backend fulfilment action.', 'info');
      return;
    }
    this.changeOrder(order, { status: 'Accepted' }, this.orderApi.confirm(order.id), 'Accepted',
      { title: `Order #${order.orderNo || order.id} was not accepted` });
  }

  togglePaymentType(order:RainbowOrder){showFeedback('This action is not available from the connected backend yet.','info');}

  // =========================================================================
  // PRIORITY OVERRIDE METHODS
  // =========================================================================
  openPriorityModal(order:RainbowOrder,content:any){showFeedback('This action is not available from the connected backend yet.','info');}

  confirmPriorityOverride() {
    if (!this.overrideReason || this.overrideReason.trim().length < 5) {
      this.overrideError = 'Please provide a mandatory operational reason (at least 5 characters).';
      return;
    }
    if (this.targetOrderForPriority) {
      const reasonFinal = `${this.overrideReason}${this.overrideCustomNote ? ': ' + this.overrideCustomNote : ''}`;
      this.workflowService.overridePriority(
        this.targetOrderForPriority.id,
        this.selectedOverrideUrgency,
        reasonFinal.trim(),
        this.currentUser
      );
      showFeedback(`Order #${this.targetOrderForPriority.id} urgency updated to ${this.selectedOverrideUrgency}!`);
      if (this.activePriorityModalRef) {
        this.activePriorityModalRef.close();
      }
    }
  }

  isOrderPriority(order: RainbowOrder | null | undefined): boolean {
    if (!order) return false;
    return order.urgency === 'Urgent' || order.priorityTier === 'P1' || order.priorityTier === 'P2';
  }

  togglePriority(order:RainbowOrder|null|undefined){showFeedback('This action is not available from the connected backend yet.','info');}

  // =========================================================================
  // FLAGGED EXCEPTION RESOLUTION METHODS
  // =========================================================================
  openExceptionModal(order: RainbowOrder, content: any) {
    this.targetOrderForException = order;
    this.selectedResolutionAction = 'widen_rider_radius';
    this.exceptionResolutionNote = '';
    this.activeExceptionModalRef = this.modalService.open(content, { centered: true, size: 'lg' });
  }

  confirmResolveException() {
    if (!this.targetOrderForException) return;

    this.workflowService.resolveException(
      this.targetOrderForException.id,
      this.selectedResolutionAction,
      this.exceptionResolutionNote || 'Resolved by Staff Console',
      this.currentUser
    );

    showFeedback(`Exception on Order #${this.targetOrderForException.id} marked Resolved!`);

    if (this.activeExceptionModalRef) {
      this.activeExceptionModalRef.close();
    }
  }

  // =========================================================================
  // DEDICATED ORDER CANCELLATION MODAL METHODS
  // =========================================================================
  openCancelOrderModal(order: RainbowOrder, content: any) {
    if (order.status !== 'Placed' || this.isChanging(order)) return;
    this.targetOrderForCancel = order;
    this.cancelReasonNotes = '';
    this.cancelError = null;
    if (order.hasOutOfStockItems || (order.hasException && order.exception?.type === 'item_out_of_stock')) {
      this.cancelReasonCategory = 'Item out of stock / Customer rejected substitution';
    } else {
      this.cancelReasonCategory = 'Customer requested cancellation via phone/app';
    }
    this.activeCancelModalRef = this.modalService.open(content, { centered: true, size: 'md' });
  }

  confirmOrderCancellation(): void {
    const order = this.targetOrderForCancel;
    if (!order) return;
    const reason = [this.cancelReasonCategory.trim(), this.cancelReasonNotes.trim()].filter(Boolean).join(': ');
    if (!reason) {
      this.cancelError = 'Enter a reason.';
      return;
    }

    this.cancelError = null;
    this.activeCancelModalRef?.close();
    this.activeCancelModalRef = undefined;
    this.targetOrderForCancel = null;
    this.changeOrder(order, { status: 'Cancelled', cancellationReason: reason }, this.api.cancel(order.id, reason), 'Cancelled',
      { title: `Order #${order.orderNo || order.id} was not cancelled` });
  }

  // =========================================================================
  // MODERATOR EDIT ORDER ITEMS & SUBSTITUTION METHODS
  // =========================================================================
  canEditOrder(order: RainbowOrder): boolean {
    return this.showOrderActions('Received') && !order.paymentVerified && order.status === 'Placed';
  }

  openEditOrderModal(order: RainbowOrder, content: TemplateRef<unknown>): void {
    if (this.loadingEditor || this.isChanging(order) || !this.canEditOrder(order)) return;
    this.loadingEditor = true;
    this.api.detail(order.id).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: detail => {
        this.loadingEditor = false;
        this.changes.markForCheck();
        if (!this.canEditOrder(toConsoleOrder(detail)) || detail.paymentStatus.toLowerCase() !== 'unpaid') {
          showFeedback('This order is no longer available to edit.', 'warning');
          return;
        }
        this.lineError = '';
        this.editedOrder = toConsoleOrder(detail);
        this.editOrderContent = content;
        this.lineOrderNo = detail.orderNo ?? '';
        this.lineDraft = detail.items.map(item => ({
          lineId: item.id, productId: item.productId, name: item.name, quantity: item.quantity, unitPrice: item.unitPrice, image:item.image,
        }));
        this.catalogQuery = '';
        this.searchedBarcode = '';
        const delivery = detail.deliveryFee ?? 0, bag = detail.bagFee ?? 0;
        const tax = detail.taxAmount ?? 0, discount = detail.discountAmount ?? 0;
        // Older detail responses omit the tip. Recover it from the saved total.
        const tip = detail.tipAmount ?? (detail.totalAmount == null ? 0
          : Math.max(0, detail.totalAmount - (detail.subTotal ?? this.lineSubtotal) - delivery - bag - tax + discount));
        this.lineCharges = { delivery, bag, tip, tax, discount };
        this.catalogResults = [];
        this.catalogLoading = false;
        this.catalogSearched = false;
        this.catalogError = '';
        this.lastAdded = null;
        this.catalogSearches.next({ query: '', delay: 0 });
        this.modalService.open(content, { size: 'lg', centered: true, scrollable: true });
      },
      error: () => {
        this.loadingEditor = false;
        this.changes.markForCheck();
        showFeedback('Unable to load the order items.', 'error');
      },
    });
  }

  /** Searches after `delay` ms. Typing waits for a pause; Enter, which scanners send, searches at once. */
  findOrderProducts(delay = 0): void {
    const query = this.catalogQuery.trim();
    if (query === this.searchedBarcode && (this.catalogSearched || (delay && this.catalogLoading))) return;
    this.searchedBarcode = query;
    this.catalogLoading = !!query;
    this.catalogSearched = false;
    this.catalogError = '';
    this.catalogResults = [];
    this.catalogSearches.next({ query, delay });
  }

  addOrderProduct(product: OrderCatalogProduct): void {
    const line = this.lineDraft.find(item => item.productId === product.id);
    if (line) {
      if (line.quantity >= 999) {
        showFeedback('An item can have a quantity of up to 999.', 'warning');
        return;
      }
      line.quantity++;
      this.lastAdded = { productId: product.id, again: true };
      return;
    }
    if (this.lineDraft.length >= 100) {
      showFeedback('An order can contain up to 100 lines.', 'warning');
      return;
    }
    // New items go first, so they show without scrolling past the rest of the order.
    this.lineDraft.unshift({ lineId: null, productId: product.id, name: product.title, quantity: 1, unitPrice: product.price, image:product.image });
    this.lastAdded = { productId: product.id, again: false };
  }

  saveLiveOrderLines(modal: { close(): void }): void {
    const order = this.editedOrder;
    if (!order || this.isChanging(order) || !this.lineDraft.length || this.lineDraft.length > 100 ||
        this.lineDraft.some(line => !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 999)) {
      if (order && !this.isChanging(order)) showFeedback('Keep at least one item and enter valid quantities.', 'warning');
      return;
    }
    const draft = this.lineDraft;
    const lines = draft.map(({ lineId, productId, quantity }) => ({ lineId, productId, quantity }));
    this.lineError = '';
    modal.close();
    this.changeOrder(order, { status: 'Accepted', subtotal: this.lineSubtotal, totalAmount: this.lineTotal },
      this.api.editLines(order.id, lines), 'Accepted', {
        title: `The changes to order #${order.orderNo || order.id} were not saved`,
        // Bring the edited items back, so they do not have to be entered again.
        shown: reason => {
          if (this.destroy.destroyed || this.lineDraft !== draft || !this.editOrderContent || this.modalService.hasOpenModals()) return false;
          this.lineError = reason;
          this.modalService.open(this.editOrderContent, { size: 'lg', centered: true, scrollable: true });
          return true;
        },
      });
  }

  applySpecificReplacement(item: RainbowOrderItem, choice: SpecificReplacementChoice) {
    this.applyItemSubstitution(item, choice.name, choice.price, choice.sku);
    if (choice.image) {
      item.image = choice.image;
    }
  }

  showCustomerChoicesAlert(item: RainbowOrderItem) {
    const choices = item.specificReplacements || this.getItemSubstitutes(item.name);
    if (!choices || choices.length === 0) {
      Swal.fire({
        icon: 'info',
        title: 'Customer Choices',
        text: 'No pre-selected specific alternative was specified by the customer for this item.',
        confirmButtonColor: '#53174D'
      });
      return;
    }

    let itemsHtml = `
      <div style="text-align: left; font-size: 13px;">
        <p class="text-muted mb-3" style="font-size: 12px;">Customer specified the following preferred alternatives for <strong>${item.originalItemName || item.name}</strong>:</p>
        <div style="display: flex; flex-direction: column; gap: 8px;">
    `;

    choices.forEach((c, idx) => {
      itemsHtml += `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: #FBFAFC; border: 1px solid #EBE5F1; border-radius: 8px; gap: 10px;">
          <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
            <img src="${c.image || 'assets/images/products/img-01.png'}" style="width: 36px; height: 36px; object-fit: cover; border-radius: 6px; border: 1px solid #DAD0E6; flex-shrink: 0;" />
            <div style="min-width: 0;">
              <div style="font-weight: 600; color: #290E28; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 250px;">${c.name}</div>
              <small style="color: #836999; font-family: monospace; font-size: 11px;">Choice #${idx + 1} &bull; <strong style="color: #53174D;">Rs ${c.price.toFixed(2)}</strong></small>
            </div>
          </div>
          <button id="swal-select-choice-${idx}" class="btn btn-sm btn-primary" style="background: #53174D; border-color: #53174D; font-size: 11px; font-weight: 600; padding: 4px 12px; border-radius: 6px; cursor: pointer; flex-shrink: 0;">
            Select
          </button>
        </div>
      `;
    });

    itemsHtml += `</div></div>`;

    Swal.fire({
      title: 'Customer Replacement Choices',
      html: itemsHtml,
      showConfirmButton: false,
      showCloseButton: true,
      width: '520px',
      didOpen: () => {
        choices.forEach((c, idx) => {
          const btn = document.getElementById(`swal-select-choice-${idx}`);
          if (btn) {
            btn.onclick = () => {
              this.applySpecificReplacement(item, c);
              Swal.close();
            };
          }
        });
      }
    });
  }

  applyAutoBestMatch(item: RainbowOrderItem) {
    const subs = this.getItemSubstitutes(item.originalItemName || item.name);
    if (subs && subs.length > 0) {
      this.applyItemSubstitution(item, subs[0].name, subs[0].price, subs[0].sku);
    } else {
      this.applyItemSubstitution(item, 'Store Selected Best Match', item.originalItemPrice || item.finalPrice);
    }
  }

  confirmCustomerPhoneResolution(item: RainbowOrderItem, action: 'approved_sub' | 'remove') {
    if (action === 'approved_sub') {
      this.applyAutoBestMatch(item);
    } else {
      this.removeItemFromOrder(item);
    }
  }

  toggleItemStockStatus(item: RainbowOrderItem) {
    item.isOutOfStock = !item.isOutOfStock;
    if (item.isOutOfStock) {
      if (item.substitutionStatus === 'None' || !item.substitutionStatus) {
        item.substitutionStatus = 'Pending Choice';
      }
    } else {
      item.substitutionStatus = 'None';
    }
  }

  applyItemSubstitution(item: RainbowOrderItem, substituteName: string, substitutePrice: number, substituteSku?: string) {
    if (!item.originalItemName) {
      item.originalItemName = item.name;
    }
    if (!item.originalItemPrice) {
      item.originalItemPrice = item.finalPrice;
    }
    item.substituteItemName = substituteName;
    item.substituteItemPrice = substitutePrice;
    item.substituteSku = substituteSku || 'SUB-' + Math.floor(100000 + Math.random() * 900000);
    item.name = substituteName;
    item.finalPrice = substitutePrice;
    item.totalPrice = item.deliveredQty * substitutePrice;
    item.substitutionStatus = 'Substituted';
    item.isOutOfStock = false;
    item.isOverridden = true;
  }

  searchSubQuery: { [key: number]: string } = {};
  newProductSearchTerm: string = '';

  searchCatalogProducts(query: string): ProductType[] {
    if (!query || query.trim().length < 2) return [];
    const q = query.trim().toLowerCase();
    return ProductList.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.barcode && p.barcode.toLowerCase().includes(q)) ||
      (p.sku && p.sku.toLowerCase().includes(q))
    ).slice(0, 5);
  }

  applyProductSubstitution(item: RainbowOrderItem, product: ProductType, itemIndex: number) {
    this.applyItemSubstitution(item, product.name, product.price, product.sku);
    item.image = product.image;
    this.searchSubQuery[itemIndex] = '';
  }

  addNewProductToOrder(prod: ProductType) {
    if (!this.selectedOrderForEdit) return;
    const newItem: RainbowOrderItem = {
      itemId: 'ITM-' + Math.floor(1000 + Math.random() * 9000),
      name: prod.name,
      image: prod.image,
      barcode: prod.barcode || prod.sku,
      sku: prod.sku,
      orderedQty: 1,
      deliveredQty: 1,
      originalPrice: prod.price,
      discountPercent: 0,
      finalPrice: prod.price,
      totalPrice: prod.price,
      isOutOfStock: false,
      substitutionStatus: 'None',
      isOverridden: true
    };
    this.editableItems.push(newItem);
    this.newProductSearchTerm = '';
  }

  applyCustomSubstitution(index: number, item: RainbowOrderItem) {
    const name = this.customSubName[index];
    const price = this.customSubPrice[index] || item.finalPrice;
    if (!name || name.trim().length === 0) return;
    this.applyItemSubstitution(item, name.trim(), price);
    this.customSubName[index] = '';
  }

  removeItemFromOrder(item: RainbowOrderItem) {
    item.substitutionStatus = 'Removed';
    item.deliveredQty = 0;
    item.totalPrice = 0;
    item.isOverridden = true;
  }

  restoreOriginalItem(item: RainbowOrderItem) {
    if (item.originalItemName) {
      item.name = item.originalItemName;
    }
    if (item.originalItemPrice) {
      item.finalPrice = item.originalItemPrice;
    }
    item.deliveredQty = item.orderedQty || 1;
    item.totalPrice = item.deliveredQty * item.finalPrice;
    item.substitutionStatus = 'None';
    item.isOutOfStock = false;
    item.substituteItemName = undefined;
    item.substituteItemPrice = undefined;
  }

  adjustItemQty(item: RainbowOrderItem, delta: number) {
    const nextQty = Math.max(0, item.deliveredQty + delta);
    item.deliveredQty = nextQty;
    item.totalPrice = nextQty * item.finalPrice;
    if (nextQty === 0) {
      item.substitutionStatus = 'Removed';
    } else if (item.substitutionStatus === 'Removed') {
      item.substitutionStatus = 'None';
    }
    item.isOverridden = true;
  }

  getCalculatedSubtotal(): number {
    return this.editableItems.reduce((acc, it) => {
      if (it.substitutionStatus === 'Removed' || it.deliveredQty === 0) return acc;
      return acc + (it.deliveredQty * it.finalPrice);
    }, 0);
  }

  getCalculatedNetTotal(): number {
    if (!this.selectedOrderForEdit) return 0;
    const subtotal = this.getCalculatedSubtotal();
    return Math.max(0, subtotal + (this.selectedOrderForEdit.deliveryFee || 0) + (this.selectedOrderForEdit.packagingFee || 0) - (this.selectedOrderForEdit.discount || 0));
  }

  getOriginalNetTotal(): number {
    return this.selectedOrderForEdit ? this.selectedOrderForEdit.totalAmount : 0;
  }

  getTotalPriceDifference(): number {
    return this.getCalculatedNetTotal() - this.getOriginalNetTotal();
  }

  saveOrderItemsEdit() {
    if (!this.selectedOrderForEdit) return;

    const success = this.workflowService.updateOrderItems(
      this.selectedOrderForEdit.id,
      this.editableItems,
      this.currentUser,
      this.editOrderNotes
    );

    if (success) {
      // Sync selectedOrder if it is currently open in details modal
      if (this.selectedOrder && this.selectedOrder.id === this.selectedOrderForEdit.id) {
        const refreshed = this.workflowService.orders.find(o => o.id === this.selectedOrderForEdit?.id);
        if (refreshed) {
          this.selectedOrder = refreshed;
        }
      }

      showFeedback(`Order #${this.selectedOrderForEdit.id} items and substitutions updated successfully. New total: Rs. ${this.getCalculatedNetTotal().toFixed(2)}`);

      if (this.activeEditModalRef) {
        this.activeEditModalRef.close();
      }
    }
  }

  getItemSubstitutes(itemName: string): SpecificReplacementChoice[] {
    const lower = (itemName || '').toLowerCase();
    if (lower.includes('oil') || lower.includes('dalda') || lower.includes('ghee')) {
      return this.suggestedSubstitutes['oil'] || [];
    }
    if (lower.includes('chicken') || lower.includes('shashlik') || lower.includes('k&n') || lower.includes('wing') || lower.includes('meat')) {
      return this.suggestedSubstitutes['chicken'] || [];
    }
    if (lower.includes('milk') || lower.includes('olper') || lower.includes('dairy')) {
      return this.suggestedSubstitutes['milk'] || [];
    }
    return [
      { name: 'Rainbow Choice Premium Alternative', price: 950, sku: 'RBN-ALT-950', image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=120&auto=format&fit=crop&q=80' }
    ];
  }

  // =========================================================================
  // REFUND & CANCELLATION APPROVAL METHODS
  // =========================================================================
  openRefundDialog(order:RainbowOrder,content:any){showFeedback('This action is not available from the connected backend yet.','info');}

  openCancelDialog(order:RainbowOrder,content:any){showFeedback('This action is not available from the connected backend yet.','info');}

  confirmRefundOrCancel() {
    if (!this.targetOrderForRefund) return;
    if (!this.refundReason || this.refundReason.trim().length < 5) {
      this.refundError = 'Please specify a valid operational reason (min 5 chars).';
      return;
    }

    const result = this.workflowService.approveRefundOrCancel(
      this.targetOrderForRefund.id,
      this.refundAmount,
      this.refundActionType,
      this.refundReason,
      this.currentUser
    );

    if (!result.success) {
      this.refundError = result.message;
      return;
    }

    showFeedback(result.message);
    if (this.activeRefundModalRef) {
      this.activeRefundModalRef.close();
    }
  }

  // =========================================================================
  // TIME LOG & PRODUCTIVITY HELPERS
  // =========================================================================
  getOrderProductivity(orderId: string): DerivedProductivityMetrics {
    return this.timeLogService.getOrderMetrics(orderId);
  }

  getOrderTimelineLogs(orderId: string): TimeLogRecord[] {
    return this.timeLogService.logs.filter(l => l.orderId === orderId);
  }

  getPriorityBadgeClass(tier?: PriorityTier): string {
    switch (tier) {
      case 'P1': return 'bg-danger text-white border-0 shadow-sm';
      case 'P2': return 'bg-warning-subtle text-warning-emphasis border border-warning';
      case 'P3': return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'P4': return 'bg-secondary-subtle text-secondary border';
      default: return 'bg-light text-muted border';
    }
  }

  copyOrderData(order: RainbowOrder) {
    const itemsSummary = order.items.map((it, idx) => `${idx + 1}. ${it.name} x${it.orderedQty} (Rs. ${it.totalPrice})`).join('\n');
    const riderText = order.assignedRider 
      ? `\nAssigned Rider: ${order.assignedRider.name}${order.assignedRider.phone ? ' - ' + order.assignedRider.phone : ''}`
      : '\nAssigned Rider: Not Assigned';

    const textToCopy = `=== AL-AMIN PORTAL ORDER ===\nOrder ID: #${order.id} (${order.uniqueCode})\nCustomer: ${order.customer.name}\nPhone: ${order.customer.phone}\nAddress: ${order.customer.deliveryAddress}\nBranch: ${order.branch}\nStatus: ${order.status}${riderText}\nPayment: ${order.paymentType} (${order.paymentChannel})\n\nITEMS:\n${itemsSummary}\n\nTotal Amount: Rs. ${order.totalAmount}`;

    navigator.clipboard.writeText(textToCopy).then(() => {
      this.copyFeedback = true;
      setTimeout(() => this.copyFeedback = false, 2500);
    });
  }

  exportToExcel() {
    const rows = [
      ['Order ID', 'Daily #', 'Unique Code', 'Date Time', 'Customer', 'Phone', 'Address', 'Assigned Rider', 'Payment Type', 'Device', 'Status', 'Amount']
    ];
    this.filteredOrders.forEach(o => {
      rows.push([
        o.id,
        o.dailyOrderNo.toString(),
        o.uniqueCode,
        `${o.date} ${o.time}`,
        o.customer.name,
        o.customer.phone,
        `"${o.customer.deliveryAddress.replace(/"/g, '""')}"`,
        o.assignedRider ? `"${o.assignedRider.name}${o.assignedRider.phone ? ' (' + o.assignedRider.phone + ')' : ''}"` : 'Unassigned',
        o.paymentType,
        o.deviceType,
        o.status,
        o.totalAmount.toString()
      ]);
    });
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `al-amin-portal-Orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'Placed':
      case 'Pending':
        return 'bg-warning-subtle text-warning-emphasis border border-warning';
      case 'Confirmed':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'Picking':
        return 'bg-info-subtle text-info border border-info-subtle';
      case 'Packed':
        return 'bg-indigo-subtle text-indigo border border-indigo-subtle';
      case 'Accepted':
        return 'bg-primary-subtle text-primary';
      case 'Rider assigned':
        return 'bg-teal-subtle text-teal border border-teal-subtle';
      case 'Out for delivery':
      case 'Dispatch':
        return 'bg-info text-white shadow-sm';
      case 'Delivered':
        return 'bg-success text-white shadow-sm';
      case 'Cancelled':
      case 'Rejected':
        return 'bg-danger text-white shadow-sm';
      case 'Refunded':
        return 'bg-secondary-subtle text-dark border';
      default:
        return 'bg-secondary-subtle text-secondary';
    }
  }

  // =========================================================================
  // RIDER ASSIGNMENT FEATURES (BACKEND INTEGRATED)
  // =========================================================================

  isRiderAccountActive(rider: PortalRider): boolean {
    return isRiderActive(rider);
  }

  isRiderOnline(rider: PortalRider): boolean {
    return isRiderAvailable(rider);
  }

  loadRiders(showOfflineIfNone = false): void {
    if (this.ridersLoading) return;
    this.riders = [];
    this.ridersLoading = true;
    this.ridersLoadError = '';
    this.orderApi.riders().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: riders => {
        this.ridersLoading = false;
        this.riders = riders ?? [];
        if (showOfflineIfNone && this.riders.length && !this.riders.some(isRiderAvailable)) {
          this.riderFilterTab = 'all';
        }
        this.changes.markForCheck();
      },
      error: () => {
        this.ridersLoading = false;
        this.ridersLoadError = 'Unable to load riders from backend. Please retry.';
        this.changes.markForCheck();
      }
    });
  }

  openAssignRiderModal(order: RainbowOrder, content: any): void {
    if (!order) return;
    if (order.status !== 'Accepted' && order.status !== 'Rider assigned') {
      showFeedback('Accept the order before assigning a rider.', 'info');
      return;
    }
    this.targetOrderForAssignment = order;
    this.riderSearchTerm = '';
    this.riderFilterTab = 'available';
    this.loadRiders(true);
    this.activeAssignModalRef = this.modalService.open(content, { size: 'lg', centered: true, scrollable: true });
  }

  getFilteredRiders(): PortalRider[] {
    return this.riders.filter(r => {
      if (this.riderFilterTab === 'available' && !this.isRiderOnline(r)) {
        return false;
      }
      if (this.riderSearchTerm.trim()) {
        const q = this.riderSearchTerm.trim().toLowerCase();
        const matchesName = (r.name || '').toLowerCase().includes(q);
        const matchesPhone = (r.phoneNumber || '').toLowerCase().includes(q);
        const matchesEmail = (r.email || '').toLowerCase().includes(q);
        const matchesId = (r.id || '').toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesEmail && !matchesId) {
          return false;
        }
      }
      return true;
    });
  }

  getRiderCounts() {
    return {
      all: this.riders.length,
      available: this.riders.filter(r => this.isRiderOnline(r)).length,
      offline: this.riders.filter(r => !this.isRiderOnline(r)).length,
    };
  }

  assignRider(order: RainbowOrder, rider: PortalRider, modal?: any): void {
    if (this.isChanging(order)) return;
    if (!this.isRiderOnline(rider)) {
      showFeedback('Only online and active riders can be assigned.', 'warning');
      return;
    }
    if (order.assignedRider?.id === rider.id) {
      (modal ?? this.activeAssignModalRef)?.close();
      return;
    }
    if (order.status !== 'Accepted' && order.status !== 'Rider assigned') {
      showFeedback('Only accepted or rider-assigned orders can be dispatched.', 'warning');
      return;
    }

    (modal ?? this.activeAssignModalRef)?.close();
    this.changeOrder(order, { status: 'Rider assigned', assignedRider: {
      id: rider.id, name: rider.name, phone: rider.phoneNumber, email: rider.email || '', deliveryStatus: 'Assigned',
    } }, this.orderApi.assignRider(order.id, rider.id), 'AssignedToRider',
      { title: `${rider.name} was not assigned to order #${order.orderNo || order.id}` });
  }

  openCompleteOrderModal(order: RainbowOrder, content: TemplateRef<unknown>): void {
    if (order.status !== 'Rider assigned' || this.isChanging(order)) return;
    this.targetOrderForCompletion = order;
    this.modalService.open(content, { centered: true, size: 'md' });
  }

  confirmOrderCompletion(modal: { close(): void }): void {
    const order = this.targetOrderForCompletion;
    if (!order) return;
    modal.close();
    this.changeOrder(order, { status: 'Delivered', paymentVerified: true }, this.orderApi.complete(order.id), 'Completed',
      { title: `Order #${order.orderNo || order.id} was not completed` });
  }

  private loadSelectedOrder(orderId: string): void {
    if (this.selectedOrder?.id === orderId) {
      this.api.detail(orderId).pipe(loaderMode('none'), takeUntilDestroyed(this.destroy)).subscribe({
        next: detail => {
          if (this.selectedOrder?.id === orderId) {
            this.selectedOrder = this.workflowService.withPendingChange(toConsoleOrder(detail));
            this.changes.markForCheck();
          }
        },
        error: () => {}
      });
    }
  }

  getWhatsAppRiderDispatchUrl(order: RainbowOrder): string {
    if (!order.assignedRider) return '';
    const phone = order.assignedRider.phone.replace(/[^0-9]/g, '');
    const cleanPhone = phone.startsWith('0') ? '92' + phone.substring(1) : phone;
    const msg = `Salam ${order.assignedRider.name},\nOrder #${order.orderNo || order.id} assigned for dispatch from ${order.branch}.\nCustomer: ${order.customer.name} (${order.customer.phone})\nAddress: ${order.customer.deliveryAddress}\nPayment: ${order.paymentType} - Total: Rs ${order.totalAmount}\nPlease deliver ASAP. Safe driving!`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  }

}

export { OrdersListComponent as OrdersList };
