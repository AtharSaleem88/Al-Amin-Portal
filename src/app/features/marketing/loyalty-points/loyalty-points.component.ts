import { PortalTooltipModule } from '@shared/ui/portal-tooltip.module';
import { showFeedback, showSaveValidation } from '@shared/utils/save-alert';
import { showSaveSuccess } from '@shared/utils/save-alert';
import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbModalModule, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import {
  LoyaltyProgramConfig,
  CustomerLoyaltyRecord,
  MOCK_LOYALTY_CONFIG,
  MOCK_CUSTOMER_LOYALTY_RECORDS,
} from '../data';
import { RAINBOW_BRANCH_OPTIONS, BranchOption } from '../../promotions/data';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'app-loyalty-points',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, NgbModalModule, NgbPaginationModule, PortalTooltipModule, ThemedNativeSelectDirective],
  templateUrl: './loyalty-points.component.html',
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

    /* Prominent Range Slider */
    .range-slider-wrapper {
      padding: 6px 0;
    }
    .custom-prominent-range {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 8px;
      border-radius: 6px;
      background: #DAD0E6;
      outline: none;
      cursor: pointer;
      display: block;
      transition: background 0.2s ease;
      margin: 0;

      &:hover {
        background: #AE98C8;
      }

      &::-webkit-slider-runnable-track {
        height: 8px;
        border-radius: 6px;
        background: #DAD0E6;
      }

      &::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: #53174D;
        border: 3px solid #ffffff;
        box-shadow: 0 1px 4px rgba(41, 14, 40, 0.35);
        cursor: grab;
        margin-top: -7px;
        transition: transform 0.15s ease, box-shadow 0.15s ease;

        &:active {
          cursor: grabbing;
          transform: scale(1.15);
        }
      }

      &:focus::-webkit-slider-thumb {
        box-shadow: 0 0 0 4px rgba(83, 23, 77, 0.25), 0 1px 4px rgba(41, 14, 40, 0.35);
      }

      &::-moz-range-track {
        height: 8px;
        border-radius: 6px;
        background: #DAD0E6;
      }

      &::-moz-range-thumb {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: #53174D;
        border: 3px solid #ffffff;
        box-shadow: 0 1px 4px rgba(41, 14, 40, 0.35);
        cursor: grab;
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
  `]
})
export class LoyaltyPointsComponent implements OnInit {
  title = 'Customer Loyalty Points Hub';
  config: LoyaltyProgramConfig = MOCK_LOYALTY_CONFIG;
  customers: CustomerLoyaltyRecord[] = MOCK_CUSTOMER_LOYALTY_RECORDS;
  branches: BranchOption[] = RAINBOW_BRANCH_OPTIONS;

  // Responsive row expand state (mobile child rows)
  expandedCustIds = new Set<string>();

  toggleCustExpand(id: string): void {
    if (this.expandedCustIds.has(id)) {
      this.expandedCustIds.delete(id);
    } else {
      this.expandedCustIds.add(id);
    }
  }

  isCustExpanded(id: string): boolean {
    return this.expandedCustIds.has(id);
  }

  // Filter State
  searchTerm: string = '';
  selectedTier: string = 'all';
  selectedBranch: string = 'all';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 25;

  // Interactive Customer Redemption Simulator
  simCartTotal: number = 4500;
  simCustomerPoints: number = 850;
  simPointsToRedeem: number = 400;

  // Manual Points Adjustment Modal State
  selectedCustomer: CustomerLoyaltyRecord | null = null;
  adjustAction: 'Award' | 'Deduct' = 'Award';
  adjustPointsCount: number = 100;
  adjustReason: string = 'Special Store Visit Goodwill Reward';

  // Feedback Notification

  constructor(private modalService: NgbModal) {}

  ngOnInit(): void {}

  get counts() {
    return {
      all: this.customers.length,
      gold: this.customers.filter(c => c.tier === 'Gold VIP Member').length,
      silver: this.customers.filter(c => c.tier === 'Silver Preferred').length,
      bronze: this.customers.filter(c => c.tier === 'Bronze Member').length,
      totalPointsInCirculation: this.customers.reduce((acc, c) => acc + (c.currentPoints || 0), 0),
      totalRedeemedPoints: this.customers.reduce((acc, c) => acc + (c.totalPointsRedeemed || 0), 0),
    };
  }

  setTierTab(tier: string) {
    this.selectedTier = tier;
    this.currentPage = 1;
  }

  resetFilters() {
    this.searchTerm = '';
    this.selectedTier = 'all';
    this.selectedBranch = 'all';
    this.currentPage = 1;
  }

  onSearchChange() {
    this.currentPage = 1;
  }

  clearSearch() {
    this.searchTerm = '';
    this.currentPage = 1;
  }

  get currentStartIndex(): number {
    return this.filteredCustomers.length === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  get currentEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredCustomers.length);
  }

  // Simulator Calculations
  get maxRedeemablePoints(): number {
    const maxByBill = Math.floor((this.simCartTotal * (this.config.maxOrderRedemptionPercentage / 100)) / this.config.redeemValueInPkr);
    return Math.min(this.simCustomerPoints, maxByBill);
  }

  get simDiscountAmount(): number {
    return Math.min(this.simPointsToRedeem, this.maxRedeemablePoints) * this.config.redeemValueInPkr;
  }

  get simFinalPayable(): number {
    return Math.max(0, this.simCartTotal - this.simDiscountAmount);
  }

  get simPointsEarnedOnOrder(): number {
    return Math.floor(this.simFinalPayable / this.config.earnPointsPerSpend);
  }

  get filteredCustomers(): CustomerLoyaltyRecord[] {
    return this.customers.filter(c => {
      if (this.selectedTier !== 'all' && c.tier !== this.selectedTier) return false;
      if (this.selectedBranch !== 'all' && !c.preferredBranch.includes(this.selectedBranch)) return false;
      if (this.searchTerm.trim()) {
        const q = this.searchTerm.toLowerCase();
        const matchesName = c.customerName.toLowerCase().includes(q);
        const matchesEmail = c.email ? c.email.toLowerCase().includes(q) : false;
        if (!matchesName && !matchesEmail) return false;
      }
      return true;
    });
  }

  get paginatedCustomers(): CustomerLoyaltyRecord[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredCustomers.slice(start, start + this.pageSize);
  }

  saveRules() {
    void showSaveSuccess('Loyalty Points Earning & Redemption rules saved successfully.');
  }

  toggleProgramStatus() {
    this.config.isEnabled = !this.config.isEnabled;
    this.showNotification(`Loyalty Program is now ${this.config.isEnabled ? 'Active' : 'Paused'}.`);
  }

  toggleBranchMultiplier(bm: any) {
    bm.isActive = !bm.isActive;
    this.showNotification(`${bm.branchName} multiplier updated to ${bm.isActive ? 'Active' : 'Inactive'}.`);
  }

  openAdjustPointsModal(cust: CustomerLoyaltyRecord, content: any) {
    this.selectedCustomer = cust;
    this.adjustAction = 'Award';
    this.adjustPointsCount = 100;
    this.adjustReason = 'Supermarket Promotion Bonus';
    this.modalService.open(content, { size: 'md', centered: true });
  }

  openHistoryModal(cust: CustomerLoyaltyRecord, content: any) {
    this.selectedCustomer = cust;
    this.modalService.open(content, { size: 'lg', centered: true });
  }

  applyPointsAdjustment(modal: any) {
    if (!this.selectedCustomer) return;
    const pts = Number(this.adjustPointsCount) || 0;
    if (pts <= 0) {
      void showSaveValidation('Please enter a valid points count.');
      return;
    }

    if (this.adjustAction === 'Award') {
      this.selectedCustomer.currentPoints += pts;
      this.selectedCustomer.totalPointsEarned += pts;
    } else {
      if (pts > this.selectedCustomer.currentPoints) {
        void showSaveValidation('Cannot deduct more points than customer balance.');
        return;
      }
      this.selectedCustomer.currentPoints -= pts;
      this.selectedCustomer.totalPointsRedeemed += pts;
    }

    this.selectedCustomer.pointsValueInPkr = this.selectedCustomer.currentPoints * this.config.redeemValueInPkr;

    this.selectedCustomer.history.unshift({
      id: `LP-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().slice(0, 10),
      type: this.adjustAction === 'Award' ? 'Admin Bonus' : 'Redeemed',
      points: this.adjustAction === 'Award' ? pts : -pts,
      amountPkr: pts * this.config.redeemValueInPkr,
      description: this.adjustReason || 'Manual Admin Points Adjustment',
      branch: 'Head Office',
    });

    this.showNotification(`${pts} Points ${this.adjustAction === 'Award' ? 'awarded to' : 'deducted from'} ${this.selectedCustomer.customerName}. New balance: ${this.selectedCustomer.currentPoints} pts (Rs. ${this.selectedCustomer.pointsValueInPkr}).`);
    modal.close();
  }

  showNotification(msg: string) {
    showFeedback(msg);
  }
}

export { LoyaltyPointsComponent as LoyaltyPoints };
