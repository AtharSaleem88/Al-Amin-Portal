export type MenuItem = {
  key?: string
  label?: string
  icon?: string
  link?: string
  collapsed?: boolean
  subMenu?: any
  isTitle?: boolean
  badge?: any
  parentKey?: string
  disabled?: boolean
  roles?: ('Admin' | 'Staff')[]
}

export const MENU: MenuItem[] = [
  {
    key: 'operations-title',
    label: 'OPERATIONS',
    isTitle: true,
    roles: ['Admin', 'Staff'],
  },
  {
    key: 'dashboards',
    icon: 'ti-layout-dashboard',
    label: 'Dashboard',
    link: '/index',
    roles: ['Admin', 'Staff'],
  },
  {
    key: 'store-settings',
    icon: 'ti-building-store',
    label: 'Store Configuration',
    link: '/store-settings',
    roles: ['Admin'],
  },
  {
    key: 'catalog-title',
    label: 'CATALOG',
    isTitle: true,
    roles: ['Admin'],
  },
  {
    key: 'category',
    icon: 'ti-layers-subtract',
    label: 'Categories',
    collapsed: false,
    roles: ['Admin'],
    subMenu: [
      {
        key: 'category-master',
        icon: 'ti-folder',
        label: 'Master Categories',
        link: '/category/list',
        parentKey: 'category',
        roles: ['Admin'],
      },
      {
        key: 'category-sub',
        icon: 'ti-layers-subtract',
        label: 'Sub Categories',
        link: '/category/sub-category',
        parentKey: 'category',
        roles: ['Admin'],
      },
    ],
  },
  {
    key: 'brands-menu',
    icon: 'ti-rosette-discount-check',
    label: 'Brands',
    link: '/category/brands',
    roles: ['Admin'],
  },
  {
    key: 'landing-sections',
    icon: 'ti-arrows-sort',
    label: 'Landing Pages',
    link: '/category/landing-sections',
    roles: ['Admin'],
  },
  {
    key: 'products-title',
    label: 'PRODUCTS',
    isTitle: true,
    roles: ['Admin'],
  },
  {
    key: 'products',
    icon: 'ti-shopping-bag',
    label: 'Products',
    link: '/product/list',
    roles: ['Admin'],
  },
  {
    key: 'media-title',
    label: 'MEDIA',
    isTitle: true,
    roles: ['Admin'],
  },
  {
    key: 'image-gallery',
    icon: 'ti-photo',
    label: 'Image Gallery',
    link: '/image-gallery',
    roles: ['Admin'],
  },
  {
    key: 'promotions-title',
    label: 'OFFERS',
    isTitle: true,
    roles: ['Admin'],
  },
  {
    key: 'product-promotions',
    icon: 'ti-tag',
    label: 'Promotions',
    link: '/promotions/list',
    roles: ['Admin'],
  },
  {
    key: 'customer-coupons',
    icon: 'ti-ticket',
    label: 'Coupons',
    link: '/coupons/list',
    roles: ['Admin'],
  },
  {
    key: 'marketing-title',
    label: 'MARKETING',
    isTitle: true,
    roles: ['Admin'],
  },
  {
    key: 'marketing',
    icon: 'ti-chart-pie',
    label: 'Marketing Hub',
    collapsed: false,
    roles: ['Admin'],
    subMenu: [
      {
        key: 'marketing-push',
        icon: 'ti-bell',
        label: 'Push Notifications',
        link: '/marketing/push-notifications',
        parentKey: 'marketing',
        roles: ['Admin'],
      },
      {
        key: 'loyalty-points',
        icon: 'ti-star',
        label: 'Loyalty Points',
        link: '/marketing/loyalty-points',
        parentKey: 'marketing',
        roles: ['Admin'],
      },
      {
        key: 'customer-wallets',
        icon: 'ti-wallet',
        label: 'Customer Wallets',
        link: '/marketing/wallets',
        parentKey: 'marketing',
        roles: ['Admin'],
      },
    ],
  },
  {
    key: 'orders-title',
    label: 'ORDERS & CUSTOMERS',
    isTitle: true,
    roles: ['Admin', 'Staff'],
  },
  {
    key: 'orders',
    icon: 'ti-shopping-bag',
    label: 'Orders',
    collapsed: false,
    roles: ['Admin', 'Staff'],
    subMenu: [
      {
        key: 'orders-list',
        icon: 'ti-clipboard-list',
        label: 'All Orders',
        link: '/orders/list',
        parentKey: 'orders',
        roles: ['Admin', 'Staff'],
      },
      {
        key: 'orders-returns',
        icon: 'ti-refresh',
        label: 'Order Returns',
        link: '/orders/returns',
        parentKey: 'orders',
        roles: ['Admin', 'Staff'],
      },
      {
        key: 'orders-feedback',
        icon: 'ti-star',
        label: 'Order Feedback',
        link: '/orders/feedback',
        parentKey: 'orders',
        roles: ['Admin', 'Staff'],
      },
    ],
  },
  {
    key: 'customer',
    icon: 'ti-users',
    label: 'Customers',
    link: '/customer/list',
    roles: ['Admin'],
  },
  {
    key: 'admin-title',
    label: 'ADMINISTRATION',
    isTitle: true,
    roles: ['Admin', 'Staff'],
  },
  {
    key: 'role',
    icon: 'ti-users',
    label: 'Staff & Access',
    collapsed: false,
    roles: ['Admin', 'Staff'],
    subMenu: [
      {
        key: 'role-list',
        icon: 'ti-id',
        label: 'Staff Directory',
        link: '/role/list',
        parentKey: 'role',
        roles: ['Admin', 'Staff'],
      },
      {
        key: 'audit-logs',
        icon: 'ti-history',
        label: 'Audit Log',
        link: '/role/audit-logs',
        parentKey: 'role',
        roles: ['Admin', 'Staff'],
      },
      {
        key: 'permissions',
        icon: 'ti-shield-lock',
        label: 'Roles & Permissions',
        link: '/role/permissions',
        parentKey: 'role',
        roles: ['Admin'],
      }
    ],
  },
];
