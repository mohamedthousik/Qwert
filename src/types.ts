export interface User {
  id: number;
  uid: string;
  email: string;
  name: string | null;
  role: 'admin' | 'staff' | 'chef' | 'customer';
  createdAt: string;
}

export interface Table {
  id: number;
  number: number;
  capacity: number;
  status: 'available' | 'occupied' | 'billing' | 'needs_cleaning';
}

export interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  price: number; // in cents
  category: 'starters' | 'mains' | 'desserts' | 'drinks';
  image: string | null;
  inStock: boolean;
}

export interface OrderItem {
  id: number;
  quantity: number;
  notes: string | null;
  menuItemId: number;
  name: string;
  price: number; // in cents
  category: string;
}

export interface Order {
  id: number;
  tableId: number | null;
  tableNumber: number | null;
  status: 'pending' | 'preparing' | 'ready' | 'served' | 'paid';
  totalAmount: number; // in cents
  createdAt: string;
  waiterName: string | null;
  items: OrderItem[];
}

export interface DashboardStats {
  totalRevenue: number;
  totalTables: number;
  occupiedTables: number;
  occupancyRate: number;
  categoryData: { name: string; value: number }[];
  dailyRevenueData: { date: string; revenue: number }[];
  popularItems: { name: string; orders: number }[];
}
