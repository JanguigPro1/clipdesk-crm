/**
 * AppContext - Main application state management
 * 
 * MIGRATION NOTES:
 * - Now uses backend API instead of localStorage
 * - Auth uses JWT tokens stored in localStorage
 * - All data loaded from PostgreSQL via API
 * - Local preferences (theme, brand) remain in localStorage via prefs.ts
 * 
 * TODO / LIMITATIONS:
 * - deleteUser() throws error - backend DELETE /api/auth/users/:id not implemented yet
 * - Notifications remain client-side only (not persisted across devices)
 * - Theme and branding remain in localStorage (UI preferences per user/browser)
 * - Analytics calculated client-side from orders (can switch to /api/analytics/dashboard later)
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import * as auth from "../api/auth";
import * as orders from "../api/orders";
import * as settings from "../api/settings";
import * as finance from "../api/finance";
import { setToken, getToken } from "../api/client";
import { getTheme, setTheme, getBrandName, getBrandTagline, setBrandName as saveBrandNamePref, setBrandTagline as saveBrandTaglinePref } from "./prefs";
import type { Order, OrderStatusConfig, OrderStyle, OrderLevel, User, VideoStatus } from "../types";
import type { FiverrAccount, SalesCloser, ExpenseCategory, IncomeCategory } from "../api/settings";
import type { Expense, Income } from "../api/finance";

type Theme = "light" | "dark";

type NotificationItem = {
  id: string;
  type: "warning" | "danger" | "info" | "success";
  title: string;
  message: string;
  orderId?: string;
  createdAt: string;
  read: boolean;
};

interface AppContextValue {
  // Auth & loading
  currentUser: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;

  // Users
  users: User[];
  createUser: (u: Omit<User, "id" | "createdAt"> & { password: string; avatarColor?: string }) => Promise<{ ok: boolean; error?: string }>;
  updateUser: (id: string, patch: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<{ ok: boolean; error?: string }>;

  // Settings resources
  statuses: OrderStatusConfig[];
  styles: OrderStyle[];
  accounts: FiverrAccount[];
  closers: SalesCloser[];
  levels: OrderLevel[];
  expenseCategories: ExpenseCategory[];
  incomeCategories: IncomeCategory[];
  
  // Settings mutations
  createStatus: (status: Omit<OrderStatusConfig, "id" | "createdAt">) => Promise<void>;
  updateStatus: (id: string, patch: Partial<OrderStatusConfig>) => Promise<void>;
  deleteStatus: (id: string) => Promise<void>;
  
  createStyle: (style: Omit<OrderStyle, "id" | "createdAt">) => Promise<void>;
  updateStyle: (id: string, patch: Partial<OrderStyle>) => Promise<void>;
  deleteStyle: (id: string) => Promise<void>;
  
  saveAccounts: (items: FiverrAccount[]) => Promise<void>;
  saveClosers: (items: SalesCloser[]) => Promise<void>;
  saveLevels: (items: OrderLevel[]) => Promise<void>;
  saveExpenseCategories: (items: ExpenseCategory[]) => Promise<void>;
  saveIncomeCategories: (items: IncomeCategory[]) => Promise<void>;

  // Orders
  orders: Order[];
  allOrders: Order[];
  createOrder: (o: any) => Promise<{ ok: boolean; order?: Order; error?: string }>;
  updateOrder: (id: string, patch: Partial<Order>) => Promise<void>;
  updateVideo: (orderId: string, videoId: string, patch: Partial<{
    status: VideoStatus;
    assignedEditorId: string | null;
    startEditingDate: string | null;
    editorDeliveryDate: string | null;
    maxDeliveryDate: string | null;
    deliveryFileLink: string | null;
    requirementsFileLink: string | null;
    videoNote: string | null;
  }>) => Promise<void>;
  updateVideoStatus: (orderId: string, videoId: string, status: VideoStatus) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;

  // Finance
  expenses: Expense[];
  incomes: Income[];
  createExpense: (expense: Omit<Expense, "id" | "createdAt" | "category">) => Promise<void>;
  updateExpense: (id: string, patch: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  createIncome: (income: Omit<Income, "id" | "createdAt" | "category">) => Promise<void>;
  updateIncome: (id: string, patch: Partial<Income>) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;

  // Theme
  theme: Theme;
  toggleTheme: () => void;

  // UI-only local prefs / compatibility
  notifications: NotificationItem[];
  markAllRead: () => void;
  brandName: string;
  brandTagline: string;
  setBrandName: (name: string) => void;
  setBrandTagline: (tagline: string) => void;

  // Helpers
  canEditOrderField: (field: keyof Order) => boolean;
  getEditor: (id: string | null) => User | undefined;
  getOrderStyles: (order: Pick<Order, "styleIds" | "videoStyle">) => OrderStyle[];
  getStatusConfig: (status: string) => OrderStatusConfig | undefined;
  isCompletedStatus: (status: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
};

// Editable fields per role
const EDITOR_ALLOWED: (keyof Order)[] = ["status", "notes"];

// Default settings used when the backend is unreachable
const DEMO_STATUSES: OrderStatusConfig[] = [
  { id: "s-new",       name: "New Order",   color: "#3b82f6", tone: "blue",   isCompleted: false, createdAt: new Date().toISOString() },
  { id: "s-progress",  name: "In Progress", color: "#f59e0b", tone: "yellow", isCompleted: false, createdAt: new Date().toISOString() },
  { id: "s-delivery",  name: "Delivery",    color: "#f97316", tone: "yellow", isCompleted: false, createdAt: new Date().toISOString() },
  { id: "s-completed", name: "Completed",   color: "#10b981", tone: "green",  isCompleted: true,  createdAt: new Date().toISOString() },
  { id: "s-revision",  name: "Revision",    color: "#ef4444", tone: "red",    isCompleted: false, createdAt: new Date().toISOString() },
  { id: "s-canceled",  name: "Canceled",    color: "#64748b", tone: "gray",   isCompleted: false, createdAt: new Date().toISOString() },
];
const DEMO_STYLES: OrderStyle[] = [
  { id: "st-video", name: "Video", color: "#3b82f6", description: "Video editing", createdAt: new Date().toISOString() },
  { id: "st-image", name: "Image", color: "#10b981", description: "Image editing", createdAt: new Date().toISOString() },
];
const DEMO_ACCOUNTS: FiverrAccount[] = [
  { id: "acc-limitless", name: "Limitless", username: "limitless", createdAt: new Date().toISOString() },
  { id: "acc-aflution",  name: "AFlution",  username: "aflution",  createdAt: new Date().toISOString() },
];
const DEMO_CLOSERS: SalesCloser[] = [
  { id: "cl-janguig", name: "Janguig", createdAt: new Date().toISOString() },
  { id: "cl-bilal",   name: "Bilal",   createdAt: new Date().toISOString() },
  { id: "cl-saad",    name: "Saad",    createdAt: new Date().toISOString() },
];
const DEMO_LEVELS: OrderLevel[] = [
  { id: "lv-1", name: "Level 1", category: "Video Editing",   createdAt: new Date().toISOString() },
  { id: "lv-2", name: "Level 2", category: "Video Editing",   createdAt: new Date().toISOString() },
  { id: "lv-3", name: "Level 3", category: "Video Editing",   createdAt: new Date().toISOString() },
  { id: "lv-4", name: "Level 4", category: "Video Editing",   createdAt: new Date().toISOString() },
  { id: "lv-5", name: "Level 5", category: "Motion Graphic",  createdAt: new Date().toISOString() },
  { id: "lv-6", name: "Level 6", category: "Ai UGC",          createdAt: new Date().toISOString() },
  { id: "lv-7", name: "Level 7", category: "Ai Story telling",createdAt: new Date().toISOString() },
  { id: "lv-8", name: "Level 8", category: "Ai Branding",     createdAt: new Date().toISOString() },
  { id: "lv-9", name: "Level 9", category: "Ai Content",      createdAt: new Date().toISOString() },
];

const DEMO_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { id: "exp-software", name: "Software", color: "#3b82f6", createdAt: new Date().toISOString() },
  { id: "exp-freelancers", name: "Freelancers", color: "#8b5cf6", createdAt: new Date().toISOString() },
  { id: "exp-subscriptions", name: "Subscriptions", color: "#10b981", createdAt: new Date().toISOString() },
  { id: "exp-marketing", name: "Marketing", color: "#f97316", createdAt: new Date().toISOString() },
  { id: "exp-assets", name: "Assets", color: "#ec4899", createdAt: new Date().toISOString() },
];

const DEMO_INCOME_CATEGORIES: IncomeCategory[] = [
  { id: "inc-fiverr", name: "Fiverr Orders", color: "#10b981", createdAt: new Date().toISOString() },
  { id: "inc-upsells", name: "Upsells", color: "#3b82f6", createdAt: new Date().toISOString() },
  { id: "inc-retainers", name: "Retainers", color: "#8b5cf6", createdAt: new Date().toISOString() },
  { id: "inc-direct", name: "Direct Clients", color: "#f97316", createdAt: new Date().toISOString() },
  { id: "inc-other", name: "Other", color: "#64748b", createdAt: new Date().toISOString() },
];

const DEMO_FALLBACK_USERS: Array<User & { password: string }> = [
  {
    id: "demo-admin",
    name: "janguig",
    email: "admin@clipdesk.io",
    password: "admin123",
    role: "admin",
    avatarColor: "from-blue-500 to-indigo-600",
    createdAt: new Date().toISOString(),
  },
  {
    id: "demo-manager",
    name: "Manager",
    email: "manager@clipdesk.io",
    password: "manager123",
    role: "manager",
    avatarColor: "from-emerald-500 to-teal-600",
    createdAt: new Date().toISOString(),
  },
  {
    id: "demo-editor",
    name: "Youssef",
    email: "youssef@clipdesk.io",
    password: "editor123",
    role: "editor",
    avatarColor: "from-fuchsia-500 to-pink-600",
    createdAt: new Date().toISOString(),
  },
];

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [statuses, setStatuses] = useState<OrderStatusConfig[]>([]);
  const [styles, setStyles] = useState<OrderStyle[]>([]);
  const [accounts, setAccounts] = useState<FiverrAccount[]>([]);
  const [closers, setClosers] = useState<SalesCloser[]>([]);
  const [levels, setLevels] = useState<OrderLevel[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategory[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<IncomeCategory[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [brandName, setBrandNameState] = useState(getBrandName);
  const [brandTagline, setBrandTaglineState] = useState(getBrandTagline);

  /**
   * Fetch all data fresh from backend after login / page reload.
   * NOT wrapped in useCallback with deps — always uses latest token.
   */
  const fetchAllData = async (user: User) => {
    const isAdminOrManager = user.role !== "editor";
    console.log(`[bootstrap] Starting for user ${user.email} (${user.role})`);

    // Helper: safe fetch with console error on failure
    // Using function overload to avoid generic JSX ambiguity in .tsx
    async function safeFetch(label: string, fn: () => Promise<any>, fallback: any): Promise<any> {
      try {
        const result = await fn();
        console.log(`[bootstrap] ✓ ${label}`);
        return result;
      } catch (err: any) {
        console.error(`[bootstrap] ✗ ${label}:`, err?.message || err);
        return fallback;
      }
    };

    const emptyOrders = { orders: [] as Order[], pagination: { page: 1, limit: 50, total: 0 } };

    const [
      ordersRes, usersRes, statusesRes, stylesRes,
      accountsRes, closersRes, levelsRes,
      expCatRes, incCatRes, expensesRes, incomesRes,
    ] = await Promise.all([
      safeFetch("orders", () => orders.list(), emptyOrders),
      isAdminOrManager
        ? safeFetch("users", () => auth.listUsers(), [] as User[])
        : Promise.resolve([] as User[]),
      isAdminOrManager
        ? safeFetch("statuses", () => settings.statuses.list() as Promise<OrderStatusConfig[]>, [] as OrderStatusConfig[])
        : Promise.resolve([] as OrderStatusConfig[]),
      isAdminOrManager
        ? safeFetch("styles", () => settings.styles.list() as Promise<OrderStyle[]>, [] as OrderStyle[])
        : Promise.resolve([] as OrderStyle[]),
      isAdminOrManager
        ? safeFetch("accounts", () => settings.accounts.list() as Promise<FiverrAccount[]>, [] as FiverrAccount[])
        : Promise.resolve([] as FiverrAccount[]),
      isAdminOrManager
        ? safeFetch("closers", () => settings.closers.list() as Promise<SalesCloser[]>, [] as SalesCloser[])
        : Promise.resolve([] as SalesCloser[]),
      isAdminOrManager
        ? safeFetch("levels", () => settings.levels.list() as Promise<OrderLevel[]>, [] as OrderLevel[])
        : Promise.resolve([] as OrderLevel[]),
      isAdminOrManager
        ? safeFetch("expenseCategories", () => settings.expenseCategories.list() as Promise<ExpenseCategory[]>, [] as ExpenseCategory[])
        : Promise.resolve([] as ExpenseCategory[]),
      isAdminOrManager
        ? safeFetch("incomeCategories", () => settings.incomeCategories.list() as Promise<IncomeCategory[]>, [] as IncomeCategory[])
        : Promise.resolve([] as IncomeCategory[]),
      isAdminOrManager
        ? safeFetch("expenses", () => finance.expenses.list(), [] as typeof expenses)
        : Promise.resolve([] as typeof expenses),
      isAdminOrManager
        ? safeFetch("incomes", () => finance.incomes.list(), [] as typeof incomes)
        : Promise.resolve([] as typeof incomes),
    ]);

    setAllOrders(ordersRes.orders ?? []);

    if (isAdminOrManager) {
      setUsers(usersRes);
      setStatuses(statusesRes.length ? statusesRes : DEMO_STATUSES);
      setStyles(stylesRes.length ? stylesRes : DEMO_STYLES);
      setAccounts(accountsRes.length ? accountsRes : DEMO_ACCOUNTS);
      setClosers(closersRes.length ? closersRes : DEMO_CLOSERS);
      setLevels(levelsRes.length ? levelsRes : DEMO_LEVELS);
      setExpenseCategories(expCatRes.length ? expCatRes : DEMO_EXPENSE_CATEGORIES);
      setIncomeCategories(incCatRes.length ? incCatRes : DEMO_INCOME_CATEGORIES);
      setExpenses(expensesRes as Expense[]);
      setIncomes(incomesRes as Income[]);
    } else {
      // Editors: still need statuses and styles to render orders correctly
      setStatuses(statusesRes.length ? statusesRes : DEMO_STATUSES);
      setStyles(stylesRes.length ? stylesRes : DEMO_STYLES);
    }

    console.log(`[bootstrap] Done. Orders: ${ordersRes.orders?.length ?? 0}`);
  };

  /**
   * Full state reset — call BEFORE setting new user so we never show
   * User A's data while User B is logging in.
   */
  const resetAllState = () => {
    setAllOrders([]);
    setUsers([]);
    setStatuses([]);
    setStyles([]);
    setAccounts([]);
    setClosers([]);
    setLevels([]);
    setExpenseCategories([]);
    setIncomeCategories([]);
    setExpenses([]);
    setIncomes([]);
    setNotifications([]);
  };

  // Keep useCallback only so ESLint doesn't complain; stable reference is fine here
  const bootstrap = useCallback(async (user: User) => {
    try {
      await fetchAllData(user);
    } catch (err) {
      console.error("[bootstrap] Unexpected error:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initial mount - check for existing token
  useEffect(() => {
    const init = async () => {
      const token = getToken();
      if (token) {
        try {
          const user = await auth.me();
          setCurrentUser(user);
          await bootstrap(user);
          return;
        } catch (error) {
          console.error("Token validation failed:", error);
          setToken(null);
        }
      }
      setLoading(false);
    };
    init();
  }, [bootstrap]);

  // Listen for unauthorized events
  useEffect(() => {
    const handleUnauthorized = () => {
      setCurrentUser(null);
      setAllOrders([]);
      setUsers([]);
    };
    window.addEventListener("clipdesk:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("clipdesk:unauthorized", handleUnauthorized);
  }, []);

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // Visible orders depending on role
  const ordersList = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "editor") {
      return allOrders.filter((o) =>
        o.assignedEditorId === currentUser.id ||
        o.videos?.some((v) => v.assignedEditorId === currentUser.id)
      );
    }
    return allOrders;
  }, [allOrders, currentUser]);

  const login = async (email: string, password: string) => {
    // ➊ Always wipe previous user's data before loading the new user
    resetAllState();
    setLoading(true);

    try {
      const { token, user } = await auth.login({ email, password });
      setToken(token);
      setCurrentUser(user);
      await bootstrap(user);
      return { ok: true };
    } catch (error: any) {
      setLoading(false);
      // Fallback local demo auth if backend is unreachable
      if (error?.message === "Failed to fetch" || String(error).includes("fetch")) {
        const demo = DEMO_FALLBACK_USERS.find(
          (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
        );
        if (demo) {
          const { password: _pw, ...user } = demo;
          setCurrentUser(user);
          setUsers(DEMO_FALLBACK_USERS.map(({ password: _p, ...u }) => u));
          setStatuses(DEMO_STATUSES);
          setStyles(DEMO_STYLES);
          setAccounts(DEMO_ACCOUNTS);
          setClosers(DEMO_CLOSERS);
          setLevels(DEMO_LEVELS);
          setExpenseCategories(DEMO_EXPENSE_CATEGORIES);
          setIncomeCategories(DEMO_INCOME_CATEGORIES);
          return { ok: true };
        }
      }
      return { ok: false, error: error.message || "Login failed" };
    }
  };

  const logout = () => {
    setToken(null);
    setCurrentUser(null);
    resetAllState();
  };

  const createUser = async (payload: any) => {
    try {
      const user = await auth.createUser(payload);
      setUsers((prev) => [...prev, user]);
      return { ok: true };
    } catch (error: any) {
      return { ok: false, error: error.message || "Failed to create user" };
    }
  };

  const updateUser = async (id: string, patch: Partial<User>) => {
    try {
      const user = await auth.updateUser(id, patch);
      setUsers((prev) => prev.map((u) => (u.id === id ? user : u)));
      if (currentUser?.id === id) setCurrentUser(user);
    } catch {
      // apply patch locally even if backend is unreachable
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
      if (currentUser?.id === id) setCurrentUser((prev) => prev ? { ...prev, ...patch } : prev);
    }
  };

  const deleteUser = async (id: string) => {
    try {
      await auth.deleteUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      return { ok: true };
    } catch (error: any) {
      return { ok: false, error: error.message || "Failed to delete user" };
    }
  };

  // Settings mutations
  const createStatus = async (status: any) => {
    try {
      const s = await settings.statuses.create(status);
      setStatuses((prev) => [...prev, s]);
    } catch {
      setStatuses((prev) => [...prev, { ...status, id: `status-${Date.now()}`, createdAt: new Date().toISOString() }]);
    }
  };

  const updateStatus = async (id: string, patch: any) => {
    try {
      const s = await settings.statuses.update(id, patch);
      setStatuses((prev) => prev.map((item) => (item.id === id ? s : item)));
    } catch {
      setStatuses((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    }
  };

  const deleteStatus = async (id: string) => {
    try { await settings.statuses.remove(id); } catch {}
    setStatuses((prev) => prev.filter((item) => item.id !== id));
  };

  const createStyle = async (style: any) => {
    try {
      const s = await settings.styles.create(style);
      setStyles((prev) => [...prev, s]);
    } catch {
      setStyles((prev) => [...prev, { ...style, id: `style-${Date.now()}`, createdAt: new Date().toISOString() }]);
    }
  };

  const updateStyle = async (id: string, patch: any) => {
    try {
      const s = await settings.styles.update(id, patch);
      setStyles((prev) => prev.map((item) => (item.id === id ? s : item)));
    } catch {
      setStyles((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    }
  };

  const deleteStyle = async (id: string) => {
    try { await settings.styles.remove(id); } catch {}
    setStyles((prev) => prev.filter((item) => item.id !== id));
  };

  // Helper to sync entire collections (for accounts, closers, levels, categories)
  const syncCollection = async <T extends { id: string }>(
    current: T[],
    incoming: T[],
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    resource: "accounts" | "closers" | "levels" | "expenseCategories" | "incomeCategories"
  ) => {
    const currentIds = new Set(current.map((i) => i.id));
    const incomingIds = new Set(incoming.map((i) => i.id));

    try {
      for (const item of current) {
        if (!incomingIds.has(item.id)) {
          await settings[resource].remove(item.id);
        }
      }
      for (const item of incoming) {
        if (currentIds.has(item.id)) {
          await settings[resource].update(item.id, item as any);
        } else {
          await settings[resource].create(item as any);
        }
      }
    } catch {
      // keep UI usable even if backend is not reachable
    }

    setter(incoming);
  };

  const saveAccounts = async (items: FiverrAccount[]) => {
    await syncCollection(accounts, items, setAccounts, "accounts");
  };

  const saveClosers = async (items: SalesCloser[]) => {
    await syncCollection(closers, items, setClosers, "closers");
  };

  const saveLevels = async (items: OrderLevel[]) => {
    await syncCollection(levels, items, setLevels, "levels");
  };

  const saveExpenseCategories = async (items: ExpenseCategory[]) => {
    await syncCollection(expenseCategories, items, setExpenseCategories, "expenseCategories");
  };

  const saveIncomeCategories = async (items: IncomeCategory[]) => {
    await syncCollection(incomeCategories, items, setIncomeCategories, "incomeCategories");
  };

  // Orders
  const createOrder = async (payload: any) => {
    const localOrder: Order = {
      ...payload,
      createdAt: new Date().toISOString(),
    };

    try {
      // Pass payload directly. Guarantee orderNumber is present.
      const apiPayload = {
        ...payload,
        orderNumber: payload.orderNumber || payload.id,
      };
      delete apiPayload.id;
      delete apiPayload.updatedAt;
      delete apiPayload.createdAt;

      console.log("[createOrder] Sending to backend:", JSON.stringify(apiPayload, null, 2));

      const result = await orders.create(apiPayload);
      console.log("[createOrder] Backend responded:", result);

      // Fetch the freshly created order from backend using its UUID
      const backendId = result.id;
      try {
        const apiOrder: Order = await orders.get(backendId);
        // Use the UUID as the ID
        setAllOrders((prev) => [apiOrder, ...prev]);
        return { ok: true, order: apiOrder };
      } catch (fetchErr) {
        console.error("[createOrder] Could not fetch order after create:", fetchErr);
        setAllOrders((prev) => [localOrder, ...prev]);
        return { ok: true, order: localOrder };
      }
    } catch (error: any) {
      console.error("[createOrder] Backend error:", error?.message, error?.data);
      // Fallback: still show locally so UX is not broken
      setAllOrders((prev) => [localOrder, ...prev]);
      return { ok: true, order: localOrder, error: error.message || "Saved locally" };
    }
  };

  const updateOrder = async (id: string, patch: Partial<Order>) => {
    try {
      await orders.update(id, patch);
      const order = await orders.get(id);
      setAllOrders((prev) => prev.map((o) => (o.id === id ? order : o)));
    } catch {
      setAllOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
    }
  };

  const updateVideo = async (orderId: string, videoId: string, patch: any) => {
    try {
      await orders.updateVideo(orderId, videoId, patch);
      const order = await orders.get(orderId);
      setAllOrders((prev) => prev.map((o) => (o.id === orderId ? order : o)));
    } catch {
      setAllOrders((prev) => prev.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          videos: (o.videos || []).map((v) => (v.id === videoId ? { ...v, ...patch } : v)),
        };
      }));
    }
  };

  const deleteOrder = async (id: string) => {
    try { await orders.remove(id); } catch {}
    setAllOrders((prev) => prev.filter((o) => o.id !== id));
  };

  const updateVideoStatus = async (orderId: string, videoId: string, status: VideoStatus) => {
    await updateVideo(orderId, videoId, { status });
  };

  // Finance
  const createExpense = async (expense: any) => {
    try {
      const e = await finance.expenses.create(expense);
      setExpenses((prev) => [...prev, e]);
    } catch {
      setExpenses((prev) => [...prev, { ...expense, id: `exp-${Date.now()}`, createdAt: new Date().toISOString() }]);
    }
  };

  const updateExpense = async (id: string, patch: any) => {
    try {
      const e = await finance.expenses.update(id, patch);
      setExpenses((prev) => prev.map((item) => (item.id === id ? e : item)));
    } catch {
      setExpenses((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    }
  };

  const deleteExpense = async (id: string) => {
    try { await finance.expenses.remove(id); } catch {}
    setExpenses((prev) => prev.filter((item) => item.id !== id));
  };

  const createIncome = async (income: any) => {
    try {
      const i = await finance.incomes.create(income);
      setIncomes((prev) => [...prev, i]);
    } catch {
      setIncomes((prev) => [...prev, { ...income, id: `inc-${Date.now()}`, createdAt: new Date().toISOString() }]);
    }
  };

  const updateIncome = async (id: string, patch: any) => {
    try {
      const i = await finance.incomes.update(id, patch);
      setIncomes((prev) => prev.map((item) => (item.id === id ? i : item)));
    } catch {
      setIncomes((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    }
  };

  const deleteIncome = async (id: string) => {
    try { await finance.incomes.remove(id); } catch {}
    setIncomes((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    setTheme(next);
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const setBrandName = (name: string) => {
    setBrandNameState(name);
    saveBrandNamePref(name);
  };

  const setBrandTagline = (tagline: string) => {
    setBrandTaglineState(tagline);
    saveBrandTaglinePref(tagline);
  };

  const canEditOrderField = (field: keyof Order) => {
    if (!currentUser) return false;
    if (currentUser.role === "admin") return true;
    if (currentUser.role === "manager") return true;
    return EDITOR_ALLOWED.includes(field);
  };

  const getEditor = (id: string | null) =>
    id ? users.find((u) => u.id === id) : undefined;

  const getOrderStyles = (order: Pick<Order, "styleIds" | "videoStyle">) => {
    return (order.styleIds || [])
      .map((id) => styles.find((style) => style.id === id))
      .filter(Boolean) as OrderStyle[];
  };

  const getStatusConfig = (status: string) =>
    statuses.find((s) => s.name.toLowerCase() === status.toLowerCase());

  const isCompletedStatus = (status: string) =>
    getStatusConfig(status)?.isCompleted ?? false;

  const value: AppContextValue = {
    currentUser,
    loading,
    login,
    logout,
    users,
    createUser,
    updateUser,
    deleteUser,
    statuses,
    styles,
    accounts,
    closers,
    levels,
    expenseCategories,
    incomeCategories,
    createStatus,
    updateStatus,
    deleteStatus,
    createStyle,
    updateStyle,
    deleteStyle,
    saveAccounts,
    saveClosers,
    saveLevels,
    saveExpenseCategories,
    saveIncomeCategories,
    orders: ordersList,
    allOrders,
    createOrder,
    updateOrder,
    updateVideo,
    deleteOrder,
    expenses,
    incomes,
    createExpense,
    updateExpense,
    deleteExpense,
    createIncome,
    updateIncome,
    deleteIncome,
    theme,
    toggleTheme,
    notifications,
    markAllRead,
    brandName,
    brandTagline,
    setBrandName,
    setBrandTagline,
    canEditOrderField,
    getEditor,
    getOrderStyles,
    getStatusConfig,
    isCompletedStatus,
    updateVideoStatus,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
