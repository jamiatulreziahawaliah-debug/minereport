export type UserRole = 'super_admin' | 'admin' | 'operator' | 'mechanic' | 'logistic' | 'boss';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: string;
}

export interface Unit {
  id: string;
  code: string;
  type: string;
  model: string;
  status: 'ready' | 'breakdown' | 'service' | 'standby';
  currentHM: number;
  lastServiceHM: number;
  nextServiceHM: number;
  updatedAt: string;
}

export interface P2HRecord {
  id: string;
  unitId: string;
  operatorId: string;
  date: string;
  hmStart: number;
  status: 'safe' | 'warning' | 'unsafe';
  items: Record<string, boolean>;
  notes: string;
  gps?: { lat: number; lng: number };
  imageUrl?: string;
}

export interface ProductionRecord {
  id: string;
  unitId: string;
  operatorId: string;
  material: string;
  ritase: number;
  location: string;
  gps?: { lat: number; lng: number };
  imageUrl?: string;
  timestamp: string;
}

export interface MaintenanceRecord {
  id: string;
  unitId: string;
  mechanicId: string;
  type: 'preventive' | 'breakdown' | 'backlog';
  description: string;
  partsUsed: { partId: string; quantity: number }[];
  status: 'open' | 'in_progress' | 'completed';
  gps?: { lat: number; lng: number };
  imageUrl?: string;
  startDate: string;
  endDate?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  partNumber: string;
  stock: number;
  minStock: number;
  unit: string;
  category: string;
}

export interface FuelRecord {
  id: string;
  unitId: string;
  amount: number;
  hm: number;
  timestamp: string;
  recordedBy: string;
}

export interface TyreRecord {
  id: string;
  serialNumber: string;
  unitId?: string;
  position?: string;
  brand: string;
  condition: number; // percentage
  installedAtHM?: number;
  status: 'active' | 'scrap' | 'retread';
}

export interface Report {
  id: string;
  senderId: string;
  senderName: string;
  title: string;
  content: string;
  category: 'incident' | 'safety' | 'operational' | 'other';
  status: 'unread' | 'read' | 'resolved';
  gps?: { lat: number; lng: number };
  imageUrl?: string;
  timestamp: string;
}
