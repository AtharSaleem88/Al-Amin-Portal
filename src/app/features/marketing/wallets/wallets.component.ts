import { showFeedback, showSaveValidation } from '@shared/utils/save-alert';
import { showSaveSuccess } from '@shared/utils/save-alert';
import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import {
  WalletSystemConfig,
  CustomerWalletAccount,
  MOCK_WALLET_CONFIG,
  MOCK_CUSTOMER_WALLETS,
} from '../data';
import { RAINBOW_BRANCH_OPTIONS, BranchOption } from '../../promotions/data';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'app-customer-wallets',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, NgbModalModule, NgbPaginationModule, NgbTooltipModule, ThemedNativeSelectDirective],
  templateUrl: './wallets.component.html',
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

    .wallet-flex-min-zero {
      flex: 1 1 auto;
      min-width: 0;
    }

    .wallet-balance-pill {
      background-color: #F9F8FB;
      color: #E08C24;
      border-color: #FDDDB5 !important;
    }

    .wallet-input-group {
      flex-wrap: nowrap;

      .form-control {
        min-width: 60px;
      }
    }

    :host-context(html[data-bs-theme="dark"]) {
      .cat-main-card,
      .cat-metric-card {
        background: #301631;
        border-color: rgba(248, 156, 36, 0.25);
        color: #E8E1EF;
      }

      .form-control-sleek {
        background: #290E28;
        border-color: rgba(248, 156, 36, 0.3);
        color: #ffffff;
      }

      .wallet-balance-pill {
        background-color: #3E2443;
        color: #F89C24;
        border-color: rgba(248, 156, 36, 0.3) !important;
      }
    }

    @media (max-width: 767.98px) {
      .wallet-search-wrap {
        width: 100%;
        margin-left: 0 !important;

        .search-box-wrapper {
          width: 100%;
          min-width: 0 !important;
          max-width: none !important;
        }
      }

      .filter-control-wrap {
        width: 100%;

        .filter-dropdown {
          flex: 1 1 auto;
          min-width: 0;
        }
      }

      .table-clean {
        th,
        td {
          padding: 10px 10px;
        }
      }
    }

    @media (max-width: 575.98px) {
      .wallet-metrics-row {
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

          small.fs-11 {
            font-size: 10px !important;
            display: block;
            margin-top: 2px;
          }
        }

        .cat-metric-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          font-size: 16px;
        }
      }

      .wallet-save-btn {
        width: 100%;
      }

      .filter-segmented-control {
        width: 100%;
        display: flex;

        .segment-btn {
          flex: 1;
          justify-content: center;
          padding: 6px 8px;
          font-size: 12px;
        }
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
export class CustomerWalletsComponent implements OnInit {
  title = 'Customer Wallets Hub';
  config: WalletSystemConfig = MOCK_WALLET_CONFIG;
  wallets: CustomerWalletAccount[] = MOCK_CUSTOMER_WALLETS;
  branches: BranchOption[] = RAINBOW_BRANCH_OPTIONS;

  // Responsive row expand state (mobile child rows)
  expandedWalletIds = new Set<string>();

  toggleWalletExpand(id: string): void {
    if (this.expandedWalletIds.has(id)) {
      this.expandedWalletIds.delete(id);
    } else {
      this.expandedWalletIds.add(id);
    }
  }

  isWalletExpanded(id: string): boolean {
    return this.expandedWalletIds.has(id);
  }

  // Filter state
  searchTerm: string = '';
  selectedBranch: string = 'all';
  selectedStatus: string = 'all';
  selectedBalanceRange: string = 'all';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 6;

  // Modal State
  selectedWallet: CustomerWalletAccount | null = null;
  adjustType: 'Credit' | 'Debit' = 'Credit';
  adjustAmount: number = 500;
  adjustReason: string = 'Customer Goodwill Refund';
  adjustChannel: 'Customer Care' | 'POS Counter' | 'App Online' = 'Customer Care';
  adjustReference: string = '';

  // Bulk Bonus State
  bulkTarget: string = 'VIP Customers';
  bulkAmount: number = 300;
  bulkCampaignName: string = 'Weekend Super Saver Special';

  // Notification Toast

  constructor(private modalService: NgbModal) {}

  ngOnInit(): void {}

  get counts() {
    return {
      all: this.wallets.length,
      active: this.wallets.filter(w => w.walletStatus === 'Active').length,
      frozen: this.wallets.filter(w => w.walletStatus === 'Frozen').length,
      totalFloat: this.wallets.reduce((sum, w) => sum + w.currentBalance, 0),
      totalTopups: this.wallets.reduce((sum, w) => sum + w.lifetimeTopups, 0),
      totalSpend: this.wallets.reduce((sum, w) => sum + w.lifetimeSpend, 0),
      totalCashback: this.wallets.reduce((sum, w) => sum + w.totalCashbackReceived, 0),
    };
  }

  setStatusTab(status: string) {
    this.selectedStatus = status;
    this.currentPage = 1;
  }

  resetFilters() {
    this.searchTerm = '';
    this.selectedBranch = 'all';
    this.selectedStatus = 'all';
    this.selectedBalanceRange = 'all';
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
    return this.filteredWallets.length === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  get currentEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredWallets.length);
  }

  get totalCirculationFloat(): number {
    return this.wallets.reduce((sum, w) => sum + w.currentBalance, 0);
  }

  get filteredWallets(): CustomerWalletAccount[] {
    return this.wallets.filter(w => {
      // Branch filter
      if (this.selectedBranch !== 'all' && !w.preferredBranch.includes(this.selectedBranch)) {
        return false;
      }
      // Status filter
      if (this.selectedStatus !== 'all' && w.walletStatus !== this.selectedStatus) {
        return false;
      }
      // Balance range
      if (this.selectedBalanceRange === 'positive' && w.currentBalance <= 0) return false;
      if (this.selectedBalanceRange === 'zero' && w.currentBalance !== 0) return false;
      if (this.selectedBalanceRange === 'high' && w.currentBalance <= 3000) return false;

      // Search term
      if (this.searchTerm.trim()) {
        const q = this.searchTerm.toLowerCase();
        const matchesName = w.customerName.toLowerCase().includes(q);
        const matchesEmail = w.email.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail) {
          return false;
        }
      }
      return true;
    });
  }

  get paginatedWallets(): CustomerWalletAccount[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredWallets.slice(start, start + this.pageSize);
  }

  saveConfig() {
    const cashback = Number(this.config.orderCashbackPercent);
    const threshold = Number(this.config.topupBonusThreshold);
    const maxLimit = Number(this.config.maxWalletBalanceLimit);
    const minTopup = Number(this.config.minTopupAmount);

    if (!Number.isFinite(cashback) || cashback < 0 || cashback > 100 ||
        !Number.isFinite(threshold) || threshold < 0 ||
        !Number.isFinite(maxLimit) || maxLimit <= 0 ||
        !Number.isFinite(minTopup) || minTopup < 0) {
      void showSaveValidation('Enter valid non-negative cashback/top-up limits and a positive max balance limit.');
      return;
    }

    void showSaveSuccess('Rainbow Wallet policies and balance limits saved successfully.');
  }

  toggleWalletFreeze(wallet: CustomerWalletAccount) {
    wallet.walletStatus = wallet.walletStatus === 'Active' ? 'Frozen' : 'Active';
    this.showNotification(`Wallet for ${wallet.customerName} has been ${wallet.walletStatus === 'Frozen' ? 'Frozen (Disabled from checkout)' : 'Unfrozen (Restored to Active)'}.`);
  }

  openAdjustModal(wallet: CustomerWalletAccount, content: unknown) {
    this.selectedWallet = wallet;
    this.adjustType = 'Credit';
    this.adjustAmount = 500;
    this.adjustReason = 'Customer Care Goodwill Refund';
    this.adjustChannel = 'Customer Care';
    this.adjustReference = `REF-${Date.now().toString().slice(-4)}`;
    this.modalService.open(content, {
      size: 'md',
      centered: true,
      scrollable: true,
      windowClass: 'wallet-modal-window',
    });
  }

  openStatementModal(wallet: CustomerWalletAccount, content: unknown) {
    this.selectedWallet = wallet;
    this.modalService.open(content, {
      size: 'lg',
      centered: true,
      scrollable: true,
      windowClass: 'wallet-modal-window',
    });
  }

  openBulkModal(content: unknown) {
    this.bulkTarget = 'VIP Customers';
    this.bulkAmount = 300;
    this.bulkCampaignName = 'Special Weekend Bonus Cashback';
    this.modalService.open(content, {
      size: 'md',
      centered: true,
      scrollable: true,
      windowClass: 'wallet-modal-window',
    });
  }

  applyBalanceAdjustment(modal: { close: () => void }) {
    if (!this.selectedWallet) return;
    const amt = Math.round((Number(this.adjustAmount) || 0) * 100) / 100;
    if (amt <= 0) {
      void showSaveValidation('Please enter a valid amount.');
      return;
    }

    if (this.adjustType === 'Credit') {
      if (this.selectedWallet.currentBalance + amt > this.config.maxWalletBalanceLimit) {
        void showSaveValidation(`Cannot exceed maximum wallet balance limit of Rs. ${this.config.maxWalletBalanceLimit}.`);
        return;
      }
      this.selectedWallet.currentBalance = Math.round((this.selectedWallet.currentBalance + amt) * 100) / 100;
      this.selectedWallet.lifetimeTopups = Math.round((this.selectedWallet.lifetimeTopups + amt) * 100) / 100;
    } else {
      if (amt > this.selectedWallet.currentBalance) {
        void showSaveValidation('Cannot debit more than the current wallet balance.');
        return;
      }
      this.selectedWallet.currentBalance = Math.round((this.selectedWallet.currentBalance - amt) * 100) / 100;
      this.selectedWallet.lifetimeSpend = Math.round((this.selectedWallet.lifetimeSpend + amt) * 100) / 100;
    }

    const now = new Date();
    this.selectedWallet.lastTransactionDate = now.toISOString().slice(0, 10);
    this.selectedWallet.transactions.unshift({
      id: `WT-${Date.now().toString().slice(-4)}`,
      date: now.toISOString().slice(0, 10),
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'Admin Adjustment',
      isCredit: this.adjustType === 'Credit',
      amount: amt,
      balanceAfter: this.selectedWallet.currentBalance,
      reference: this.adjustReference || this.adjustReason,
      channel: this.adjustChannel,
      branch: this.selectedWallet.preferredBranch.split('-')[1] || this.selectedWallet.preferredBranch,
    });

    this.showNotification(`Rainbow Wallet for ${this.selectedWallet.customerName} ${this.adjustType === 'Credit' ? 'credited' : 'debited'} with Rs. ${amt}. New Balance: Rs. ${this.selectedWallet.currentBalance}.`);
    modal.close();
  }

  applyBulkCashback(modal: { close: () => void }) {
    const amt = Math.round((Number(this.bulkAmount) || 0) * 100) / 100;
    if (amt <= 0) {
      void showSaveValidation('Please enter a valid amount.');
      return;
    }

    let affectedCount = 0;
    const now = new Date();

    this.wallets.forEach(w => {
      let eligible = false;
      if (this.bulkTarget === 'VIP Customers' && w.isVip) eligible = true;
      if (this.bulkTarget === 'All Customers') eligible = true;
      if (this.bulkTarget.includes('Valencia') && w.preferredBranch.includes('Valencia')) eligible = true;
      if (this.bulkTarget.includes('Clifton') && w.preferredBranch.includes('Clifton')) eligible = true;

      if (eligible && w.walletStatus === 'Active') {
        w.currentBalance = Math.round((w.currentBalance + amt) * 100) / 100;
        w.totalCashbackReceived = Math.round((w.totalCashbackReceived + amt) * 100) / 100;
        w.lastTransactionDate = now.toISOString().slice(0, 10);
        w.transactions.unshift({
          id: `WT-B${Date.now().toString().slice(-3)}${affectedCount}`,
          date: now.toISOString().slice(0, 10),
          time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'Cashback Bonus',
          isCredit: true,
          amount: amt,
          balanceAfter: w.currentBalance,
          reference: this.bulkCampaignName.trim() || 'Promotional Cashback Bonus',
          channel: 'Automated System',
          branch: w.preferredBranch,
        });
        affectedCount++;
      }
    });

    this.showNotification(`Successfully distributed Rs. ${amt} promotional cashback to ${affectedCount} customer wallet(s).`);
    modal.close();
  }

  showNotification(msg: string) {
    showFeedback(msg);
  }
}

export { CustomerWalletsComponent as CustomerWallets, CustomerWalletsComponent as WalletsComponent };
