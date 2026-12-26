export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: number;
}

export interface StoredUser extends User {
  passwordHash: string;
}

export type ProductCategory =
  | 'Headphones'
  | 'Earbuds'
  | 'Neckbands'
  | 'Speakers'
  | 'Smartwatches';

export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: ProductCategory;
  price: number;
  originalPrice: number;
  badge?: string;
  rating: number;
  reviewCount: number;
  stock: number;
  colors: string[];
  specs: string[];
  description: string;
  imageUrl: string;
  featured?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CartItemInput {
  productId: string;
  color: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  color: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export type OrderStatus =
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'UPI' | 'Card' | 'COD';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
  address: ShippingAddress;
  status: OrderStatus;
  createdAt: number;
  updatedAt: number;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: number;
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  lowStockCount: number;
  subscriberCount: number;
}

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Headphones',
  'Earbuds',
  'Neckbands',
  'Speakers',
  'Smartwatches',
];

export const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
];
