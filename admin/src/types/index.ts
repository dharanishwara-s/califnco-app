export type UserRole = "customer" | "dealer" | "admin";
export type DealerStatus = "none" | "pending" | "approved" | "rejected";
export type ProductCategory =
  | "purifiers"
  | "dispensers"
  | "pumps"
  | "filters"
  | "spares";

export type OrderType = "retail" | "bulk";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type ServiceType =
  | "installation"
  | "repair"
  | "amc"
  | "filter_replacement"
  | "tds_check";

export type ServiceSlot = "morning" | "afternoon" | "evening";
export type ServiceStatus =
  | "requested"
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled";

export type NotificationChannelStatus = "sent" | "skipped" | "failed";

export interface Address {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
  isDefault?: boolean;
}

export interface DealerProfile {
  businessName: string;
  gstNumber?: string;
  businessAddress: string;
  city: string;
  expectedMonthlyVolume?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  dealerStatus: DealerStatus;
  dealerProfile: DealerProfile | null;
  dealerRejectionReason: string | null;
  dealerReviewedAt: unknown | null;
  dealerReviewedBy: string | null;
  addresses: Address[];
  fcmTokens: string[];
  referralCode: string;
  referredBy: string | null;
  referralPoints: number;
  darkModePreference?: "system" | "light" | "dark";
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: ProductCategory;
  brand: string;
  shortDescription: string;
  description: string;
  retailPrice: number;
  mrp: number;
  imageUrl: string;
  galleryUrls: string[];
  specs: Record<string, string>;
  stock: number;
  inStock: boolean;
  rating: number;
  reviewCount: number;
  featured: boolean;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BulkTier {
  minQty: number;
  unitPrice: number;
}

export interface DealerPricing {
  productId: string;
  wholesalePrice: number;
  minOrderQty: number;
  bulkTiers: BulkTier[];
  updatedAt?: unknown;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface StatusHistoryEntry {
  status: string;
  note?: string;
  changedBy: string;
  at: unknown;
}

export interface Order {
  orderId: string;
  userId: string;
  userEmail: string;
  userName: string;
  userPhone: string;
  orderType: OrderType;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  referralPointsUsed?: number;
  currency: "INR";
  deliveryAddress: Omit<Address, "id" | "isDefault">;
  paymentMethod: "razorpay_test";
  paymentStatus: PaymentStatus;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  razorpaySignatureVerified: boolean;
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  notes: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceBooking {
  bookingId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  serviceType: ServiceType;
  productId: string | null;
  productName: string;
  issueDescription: string;
  preferredDate: string;
  preferredSlot: ServiceSlot;
  address: Omit<Address, "id" | "isDefault">;
  status: ServiceStatus;
  assignedTechnician: string | null;
  adminNotes: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: "order" | "dealer" | "service" | "referral" | "promo";
  entityId: string | null;
  channels: {
    fcm: NotificationChannelStatus;
    email: NotificationChannelStatus;
    sms: NotificationChannelStatus;
  };
  read: boolean;
  readAt: unknown | null;
  createdAt?: unknown;
}
