export type Role = "admin" | "manager" | "editor";

export type OrderStatus = string;
export type VideoStatus = "New Video" | "Editing" | "Delivered" | "Revision" | "Approved";

export interface OrderVideo {
  id: string;
  videoNumber: string;
  status: VideoStatus;
  note: string;
  deliveryFileLink: string;
  requirementsFileLink: string;
  startEditingDate: string;
  editorDeliveryDate: string;
  maxDeliveryDate: string;
  assignedEditorId: string | null;
  styleIds: string[];
}

export interface OrderStatusConfig {
  id: string;
  name: string;
  color: string;
  tone: "gray" | "blue" | "green" | "yellow" | "red" | "violet";
  isCompleted: boolean;
  createdAt: string;
}

export interface OrderStyle {
  id: string;
  name: string;
  color: string;
  description?: string;
  createdAt: string;
}

export interface FiverrAccount {
  id: string;
  name: string;
  username: string;
  createdAt: string;
}

export interface SalesCloser {
  id: string;
  name: string;
  createdAt: string;
}

export interface OrderLevel {
  id: string;
  name: string;
  category: string;
  createdAt: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  notes: string;
  createdAt: string;
}

export interface IncomeCategory {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface Income {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  notes: string;
  createdAt: string;
}

export type DayOfWeek = "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarColor: string; // tailwind gradient
  dayOff?: DayOfWeek | null; // weekly day off (full day for editors, afternoon for managers)
  workingHours?: string; // e.g. "9:00 AM → 7:00 PM" or "9:00 AM → 1:00 PM"
  createdAt: string;
}

export interface Order {
  id: string; // ORD-XXXX
  clientName: string;
  clientLogo?: string;
  fiverrUsername: string;
  saleDate: string; // ISO, when order was sold
  orderDate: string; // ISO, when received/created
  accountId: string | null;
  videoQuantity: number;
  totalVideos: number;
  videos: OrderVideo[];
  saleMadeById: string | null;
  levelId: string | null;
  videoStyle?: string; // legacy primary style name, kept for existing saved data
  styleIds: string[];
  price: number;
  assignedEditorId: string | null;
  status: OrderStatus;
  startDate: string; // ISO
  editorDeliveryDate: string; // ISO, internal scheduled editor finish date
  maxDeliveryDate: string; // ISO, latest allowed delivery date before auto-late
  deadline: string; // ISO
  actualDeliveryDate: string | null; // ISO
  notes: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: "warning" | "danger" | "info" | "success";
  title: string;
  message: string;
  orderId?: string;
  createdAt: string;
  read: boolean;
}
