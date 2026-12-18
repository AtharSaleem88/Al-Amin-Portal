import { showFeedback } from '@shared/utils/save-alert';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize, switchMap, timer } from 'rxjs';
import { CampaignAudience, CampaignTarget, NotificationCampaign, NotificationCampaignApi, NotificationRecipient, NotificationSummary } from '@data/notifications/notification-campaign.api';
import { confirmAction } from '@shared/utils/confirmation';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, ElementRef, HostListener, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbDropdownModule, NgbModal, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'app-push-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, NgbDropdownModule, NgbModalModule, NgbPaginationModule, NgbTooltipModule, ThemedNativeSelectDirective],
  templateUrl: './push-notifications.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [`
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

    .composer-card {
      overflow: visible;
    }

    .composer-card-header {
      border-radius: 12px 12px 0 0;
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
      tbody tr:not(.dtr-child-row) {
        transition: background-color 0.15s ease;
        &:hover {
          background-color: #FBFAFC;
        }
      }
    }

    .cat-row {
      transition: background-color 0.15s ease;
      cursor: default;
      &:hover {
        background-color: #FBFAFC;
      }
    }

    .campaign-table {
      width: 100%;

      > thead > tr > th {
        padding: 12px 14px;
        white-space: nowrap;
        font-size: 11px;
      }

      > tbody > tr:not(.dtr-child-row) > td {
        padding: 12px 14px;
        line-height: 1.4;
      }

      .text-dark { color: #51365B !important; }
      .campaign-title { color: #290E28 !important; }

      .campaign-title,
      .campaign-message {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        overflow-wrap: anywhere;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-height: 24px;
        max-width: 100%;
        white-space: normal;
        text-align: left;
        line-height: 1.3;
        font-weight: 600;

        :is(iconify-icon, .portal-icon) { flex-shrink: 0; }
      }

      .cat-action-btn {
        flex: 0 0 28px;
        width: 28px;
        height: 28px;
      }
    }

    :host-context(html[data-bs-theme="dark"]) .campaign-table {
      .text-dark { color: #E8E1EF !important; }
      .campaign-title { color: #F5F3F8 !important; }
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

    /* Page Select Dropdown */
    .page-select-input {
      width: 95px;
      height: 34px;
      font-size: 12px;
      font-weight: 500;
      color: #51365B;
      background-color: #ffffff;
      border: 1px solid #DAD0E6;
      border-radius: 7px;
      padding-left: 8px;
      padding-right: 22px;
      cursor: pointer;

      &:focus {
        border-color: #53174D;
        box-shadow: 0 0 0 2px rgba(83, 23, 77, 0.1);
      }
    }

    /* Responsive Child Rows (Mobile / Small Screens) */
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
        width: 32%;
        min-width: 90px;
        padding: 9px 12px !important;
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
        padding: 9px 12px !important;
        font-size: 12px !important;
        color: #391E3D;
        vertical-align: middle;
        background: #ffffff;
        word-break: break-word;
        line-height: 1.4 !important;
      }
    }

    /* Form Controls & Inputs */
    .form-control-sleek {
      border: 1px solid #DAD0E6;
      border-radius: 8px;
      font-size: 13px;
      color: #290E28;
      padding: 8px 12px;
      transition: all 0.15s ease;

      &:focus {
        border-color: #53174D;
        box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.1);
      }
    }

    /* Searchable Customer Dropdown Combobox */
    .customer-combobox { position: relative; }
    .customer-combobox-search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #AE98C8; font-size: 15px; pointer-events: none; }
    .customer-combobox-input { padding-left: 34px; padding-right: 58px; }
    .customer-combobox-actions { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); display: inline-flex; gap: 2px; }
    .customer-combobox-btn {
      border: none; background: transparent; color: #836999; width: 24px; height: 24px; border-radius: 6px; padding: 0;
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
      &:hover { background: #F6F3F9; color: #53174D; }
      .ti-chevron-down { transition: transform 0.15s ease; &.is-open { transform: rotate(180deg); } }
    }
    .customer-combobox-menu {
      position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 1050; background: #fff;
      border: 1px solid #EBE5F1; border-radius: 10px; box-shadow: 0 12px 28px rgba(41, 14, 40, 0.12);
      max-height: 240px; overflow-y: auto; padding: 4px;
    }
    .customer-combobox-option {
      width: 100%; border: none; background: transparent; border-radius: 7px; padding: 8px 10px; text-align: left;
      display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer;
      &:hover { background: #F8F5FB; }
      &.is-selected { background: #F4EEF8; color: #53174D; }
    }
    .customer-option-main { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; min-width: 0; }
    .customer-option-name { font-size: 13px; font-weight: 600; color: #290E28; }
    .customer-option-meta { font-size: 12px; color: #836999; }
    .customer-option-check { color: #53174D; font-weight: 700; font-size: 13px; flex-shrink: 0; }
    .customer-combobox-empty { padding: 10px 12px; font-size: 12.5px; color: #836999; text-align: center; }

    /* Audience & Timing Selectable Cards */
    .audience-option-card, .timing-option-card {
      border: 1px solid #EBE5F1;
      border-radius: 10px;
      padding: 14px 16px;
      background: #ffffff;
      cursor: pointer;
      transition: all 0.2s ease;
      height: 100%;

      &:hover {
        border-color: #DAD0E6;
        background: #FBFAFC;
      }

      &.selected {
        border-color: #53174D;
        background: #FBFAFC;
        border-width: 1.5px;
      }
    }

    .timing-icon-box {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: all 0.15s ease;
    }

    /* Emoji Chip */
    .emoji-toolbar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }

    .emoji-chip {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif;
      flex: 0 0 32px;
      width: 32px;
      height: 32px;
      padding: 0;
      font-size: 14px;
      line-height: 1;
      border-radius: 6px;
      border: 1px solid #EBE5F1;
      background: #ffffff;
      cursor: pointer;
      transition: all 0.15s ease;
      &:hover {
        background: #F6F3F9;
        border-color: #DAD0E6;
        transform: translateY(-1px);
      }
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

    .toolbar-search-group {
      flex-wrap: nowrap !important;
      max-width: 100%;

      .search-box-wrapper {
        flex: 1 1 220px;
        width: 220px;
        min-width: 0 !important;
        max-width: 280px !important;
      }
    }

    @media (max-width: 767.98px) {
      .toolbar-search-group {
        width: 100%;
        margin-left: 0 !important;
        display: flex;
        align-items: center;

        .search-box-wrapper {
          flex: 1 1 auto;
          width: auto;
          min-width: 0 !important;
          max-width: none !important;
        }
      }

      .filter-segmented-control {
        width: 100%;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));

        .segment-btn {
          justify-content: center;
          padding: 6px 8px;
          font-size: 12px;
          gap: 4px;

          .count-pill {
            font-size: 10px;
            padding: 1px 5px;
          }
        }
      }

      .filter-bar-strip {
        padding: 10px 12px;

        .filter-control-wrap {
          width: 100%;
          .filter-dropdown {
            flex: 1 1 auto;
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

    .selected-customer-card {
      background: #FBFAFC;
      border: 1px solid #EBE5F1;
    }

    @media (min-width: 992px) {
      .campaign-col-details {
        min-width: 180px;
      }
    }

    :host-context(html[data-bs-theme="dark"]) {
      .cat-main-card,
      .cat-metric-card,
      .audience-option-card,
      .timing-option-card,
      .selected-customer-card,
      .customer-combobox-menu,
      .emoji-chip {
        background: #301631;
        border-color: rgba(248, 156, 36, 0.25);
        color: #E8E1EF;
      }

      .audience-option-card.selected,
      .timing-option-card.selected {
        border-color: #F89C24;
        background: #3E2443;
      }

      .customer-option-name {
        color: #F5F3F8;
      }

      .customer-option-meta {
        color: #AE98C8;
      }

      .customer-combobox-option:hover,
      .customer-combobox-option.is-selected {
        background: #3E2443;
      }

      .form-control-sleek {
        background: #290E28;
        border-color: rgba(248, 156, 36, 0.3);
        color: #ffffff;
      }
    }

    @media (max-width: 575.98px) {
      .push-metrics-row {
        .cat-metric-card {
          padding: 12px 13px;

          .fs-12 {
            font-size: 10.5px !important;
            line-height: 1.25;
          }

          .fs-22 {
            font-size: 18px !important;
            line-height: 1.2;
          }
        }

        .cat-metric-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          font-size: 16px;
        }
      }

      .push-submit-btn {
        width: 100%;
      }

      .campaign-table {
        > thead > tr > th,
        > tbody > tr:not(.dtr-child-row) > td {
          padding: 8px 10px;
        }
      }

      .dtr-child-table {
        .dtr-child-title {
          width: 32%;
          min-width: 90px;
          padding: 8px 10px !important;
          font-size: 11px !important;
          line-height: 1.3 !important;
          vertical-align: middle;
          word-break: normal;
        }

        .dtr-child-data {
          padding: 8px 10px !important;
          font-size: 12px !important;
          word-break: break-word;
        }
      }
    }
  `]
})
export class PushNotificationsComponent implements OnInit {
  private readonly api = inject(NotificationCampaignApi);
  private readonly destroy = inject(DestroyRef);
  private listRequest?: Subscription;
  private recipientRequest?: Subscription;
  private estimateRequest?: Subscription;
  readonly expandedRowIds = new Set<string>();

  counts: NotificationSummary = { all: 0, sent: 0, scheduled: 0, draft: 0, totalSentRecipients: null };
  paginatedNotifications: NotificationCampaign[] = [];
  total = 0;
  filterAudience = 'all';
  filterStatus = 'all';
  searchTerm = '';
  currentPage = 1;
  pageSize = 6;
  loading = false;
  busy = false;
  loadError = '';
  actionError = '';
  formError = '';
  selectedNotification: NotificationCampaign | null = null;

  formTitle = '';
  formMessage = '';
  formTargetType: CampaignAudience | '' = '';
  formTargetSegment = '';
  formTargetCustomerId = '';
  formCustomerSearch = '';
  formTiming: 'immediate' | 'scheduled' = 'immediate';
  formScheduleDate = '';
  formScheduleTime = '';
  segments: string[] = [];
  filteredCustomersList: NotificationRecipient[] = [];
  selectedCustomer: NotificationRecipient | null = null;
  customerDropdownOpen = false;
  customersLoading = false;
  estimatedRecipientsCount: number | null = null;
  audienceError = '';
  @ViewChild('customerCombobox') customerComboboxRef?: ElementRef<HTMLElement>;

  constructor(private modalService: NgbModal) {}

  ngOnInit(): void { this.loadPage(1); }

  @HostListener('document:pointerdown', ['$event'])
  onDocumentPointerDown(event: Event): void {
    if (this.customerDropdownOpen && !this.customerComboboxRef?.nativeElement.contains(event.target as Node)) {
      this.customerDropdownOpen = false;
    }
  }

  get selectedCustomerDetail(): NotificationRecipient | undefined {
    if (this.selectedCustomer && this.selectedCustomer.id === this.formTargetCustomerId) {
      return this.selectedCustomer;
    }
    return this.filteredCustomersList.find(recipient => recipient.id === this.formTargetCustomerId);
  }

  get currentStartIndex(): number { return this.total ? (this.currentPage - 1) * this.pageSize + 1 : 0; }
  get currentEndIndex(): number { return Math.min(this.currentPage * this.pageSize, this.total); }

  private get target(): CampaignTarget | null {
    const type = this.formTargetType;
    if (!type || (type === 'segment' && !this.formTargetSegment) ||
        (type === 'individual' && !this.formTargetCustomerId)) return null;
    return {
      targetType: type,
      targetSegment: type === 'segment' ? this.formTargetSegment : null,
      targetCustomerId: type === 'individual' ? this.formTargetCustomerId : null,
    };
  }

  toggleRowExpand(id: string): void {
    if (this.expandedRowIds.has(id)) this.expandedRowIds.delete(id);
    else this.expandedRowIds.add(id);
  }

  isRowExpanded(id: string): boolean { return this.expandedRowIds.has(id); }
  setStatusTab(status: string): void { this.filterStatus = status; this.loadPage(1); }
  onSearchChange(): void { this.loadPage(1, 300); }
  clearSearch(): void { this.searchTerm = ''; this.loadPage(1); }

  resetFilters(): void {
    this.filterAudience = this.filterStatus = 'all';
    this.clearSearch();
  }

  loadPage(page: number, delay = 0): void {
    this.listRequest?.unsubscribe();
    this.currentPage = page;
    this.loading = true;
    this.loadError = '';
    this.expandedRowIds.clear();
    const query = { page, pageSize: this.pageSize, search: this.searchTerm.trim(), status: this.filterStatus, audience: this.filterAudience };
    this.listRequest = timer(delay).pipe(
      switchMap(() => this.api.list(query)),
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.loading = false; }),
    ).subscribe({
      next: result => {
        this.paginatedNotifications = result.data;
        this.total = result.total;
        this.counts = result.summary;
        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > lastPage) {
          queueMicrotask(() => { if (!this.destroy.destroyed && page === this.currentPage) this.loadPage(lastPage); });
        }
      },
      error: () => {
        this.paginatedNotifications = [];
        this.total = 0;
        this.loadError = 'Could not load campaigns. Reset filters to try again.';
      },
    });
  }

  setAudience(audience: CampaignAudience): void {
    this.formTargetType = audience;
    this.audienceError = '';
    this.customerDropdownOpen = false;
    this.refreshEstimate();
    if (audience === 'segment' && !this.segments.length) {
      this.api.segments().pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: segments => { this.segments = segments; },
        error: () => { if (this.formTargetType === audience) this.audienceError = 'Could not load customer segments.'; },
      });
    }
    if (audience === 'individual' && !this.filteredCustomersList.length) {
      this.fetchRecipients(this.formTargetCustomerId ? '' : this.formCustomerSearch, 0);
    }
  }

  openCustomerDropdown(): void {
    this.customerDropdownOpen = true;
    if (!this.filteredCustomersList.length && !this.customersLoading) {
      this.fetchRecipients(this.formTargetCustomerId ? '' : this.formCustomerSearch, 0);
    }
  }

  toggleCustomerDropdown(event: Event): void {
    event.stopPropagation();
    if (this.customerDropdownOpen) {
      this.customerDropdownOpen = false;
      return;
    }
    this.openCustomerDropdown();
  }

  selectCustomer(customer: NotificationRecipient): void {
    this.selectedCustomer = customer;
    this.formTargetCustomerId = customer.id;
    this.formCustomerSearch = customer.phone ? `${customer.name} · ${customer.phone}` : customer.name;
    this.customerDropdownOpen = false;
    this.audienceError = '';
    this.refreshEstimate();
  }

  clearCustomerSelection(event: Event): void {
    event.stopPropagation();
    this.selectedCustomer = null;
    this.formTargetCustomerId = '';
    this.formCustomerSearch = '';
    this.customerDropdownOpen = true;
    this.refreshEstimate();
    this.fetchRecipients('', 0);
  }

  searchRecipients(search: string): void {
    this.formCustomerSearch = search;
    this.selectedCustomer = null;
    this.formTargetCustomerId = '';
    this.filteredCustomersList = [];
    this.audienceError = '';
    this.customerDropdownOpen = true;
    this.refreshEstimate();
    this.fetchRecipients(search, 250);
  }

  private fetchRecipients(search: string, delay: number): void {
    this.recipientRequest?.unsubscribe();
    this.customersLoading = true;
    this.recipientRequest = timer(delay).pipe(
      switchMap(() => this.api.recipients(search.trim())),
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.customersLoading = false; }),
    ).subscribe({
      next: result => { this.filteredCustomersList = result.data; },
      error: () => { if (this.formTargetType === 'individual') this.audienceError = 'Could not search customers.'; },
    });
  }

  refreshEstimate(): void {
    this.estimateRequest?.unsubscribe();
    this.estimatedRecipientsCount = null;
    const target = this.target;
    if (!target) return;
    this.audienceError = '';
    this.estimateRequest = this.api.estimate(target).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: result => { this.estimatedRecipientsCount = result.count; },
      error: () => { this.audienceError = 'Could not estimate audience reach.'; },
    });
  }

  addEmoji(emoji: string): void {
    const next = this.formTitle + (this.formTitle ? ' ' : '') + emoji;
    if (next.length <= 100) this.formTitle = next;
  }

  sendPushNotification(): void {
    if (this.busy) return;
    this.formError = '';
    const title = this.formTitle.trim();
    const message = this.formMessage.trim();
    const target = this.target;
    if (!title || title.length > 100 || !message || message.length > 250 || !target) {
      this.formError = 'Enter a title and message, then choose an audience.';
      showFeedback(this.formError, 'warning');
      return;
    }
    const scheduled = this.formTiming === 'scheduled';
    const timestamp = scheduled ? Date.parse(this.formScheduleDate + 'T' + this.formScheduleTime + ':00+05:00') : null;
    if (timestamp !== null && (!Number.isFinite(timestamp) || timestamp <= Date.now())) {
      this.formError = 'Choose a future date and time in Pakistan time.';
      showFeedback(this.formError, 'warning');
      return;
    }

    this.busy = true;
    this.api.create({ ...target, title, message, scheduledAt: timestamp === null ? null : new Date(timestamp).toISOString() })
      .pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
        next: campaign => {
          if (campaign.status === 'Failed') {
            this.formError = campaign.recipientsCount === 0
              ? 'No active customer app devices were found for this audience.'
              : 'Notification dispatch failed. Check Firebase credentials or device tokens.';
            showFeedback(this.formError, 'error');
            this.loadPage(1);
            return;
          }
          showFeedback(campaign.status === 'Sent' ? 'Campaign sent.' :
            campaign.status === 'Scheduled' && campaign.scheduledAt ? 'Campaign scheduled.' : 'Campaign queued for dispatch.');
          this.formTitle = this.formMessage = '';
          this.resetFilters();
        },
        error: error => {
          this.formError = error.error?.title || error.error?.message || 'Could not submit the campaign.';
          showFeedback(this.formError, 'error');
        },
      });
  }

  async cancelScheduledNotification(campaign: NotificationCampaign): Promise<void> {
    if (this.busy || campaign.status !== 'Scheduled' || !campaign.scheduledAt ||
        !await confirmAction('Cancel scheduled notification "' + campaign.title + '"?', 'Cancel scheduled notification?', 'Cancel dispatch') ||
        this.destroy.destroyed || this.busy) return;
    this.busy = true;
    this.actionError = '';
    this.api.cancel(campaign.id).pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
      next: () => { showFeedback('Scheduled dispatch cancelled.'); this.loadPage(this.currentPage); },
      error: error => {
        this.actionError = error.error?.title || 'Could not cancel the scheduled dispatch.';
        showFeedback(this.actionError, 'error');
      },
    });
  }

  openDetailsModal(campaign: NotificationCampaign, content: TemplateRef<unknown>): void {
    this.selectedNotification = campaign;
    this.modalService.open(content, {
      size: 'lg',
      centered: true,
      scrollable: true,
      windowClass: 'push-details-modal-window',
    });
  }
}

export { PushNotificationsComponent as PushNotifications };
