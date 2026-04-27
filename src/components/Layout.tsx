import { useState, type ReactNode } from "react";
import { useApp } from "../store/AppContext";
import { Icon } from "./Icons";
import { cn } from "../utils/cn";
import { Avatar } from "./ui";
import { relativeTime } from "../utils/format";

export type PageKey =
  | "dashboard"
  | "orders"
  | "calendar"
  | "editors"
  | "expenses"
  | "incomes"
  | "analytics"
  | "settings";

interface LayoutProps {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  children: ReactNode;
  onQuickAdd: () => void;
  onOpenOrder: (id: string) => void;
}

export default function Layout({
  page,
  onNavigate,
  children,
  onQuickAdd,
  onOpenOrder,
}: LayoutProps) {
  const { currentUser, logout, theme, toggleTheme, notifications, markAllRead, brandName, brandTagline } =
    useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const role = currentUser?.role || "editor";
  const unread = notifications.filter((n) => !n.read).length;

  const navItems: { key: PageKey; label: string; icon: any; roles: string[] }[] = [
    { key: "dashboard", label: "Dashboard", icon: Icon.Dashboard, roles: ["admin", "manager", "editor"] },
    { key: "orders", label: "Orders", icon: Icon.Orders, roles: ["admin", "manager", "editor"] },
    { key: "calendar", label: "Calendar", icon: Icon.Calendar, roles: ["admin", "manager"] },
    { key: "editors", label: "Editors", icon: Icon.Editors, roles: ["admin", "manager"] },
    { key: "expenses", label: "Expenses", icon: Icon.Money, roles: ["admin", "manager"] },
    { key: "incomes", label: "Incomes", icon: Icon.Money, roles: ["admin", "manager"] },
    { key: "analytics", label: "Analytics", icon: Icon.Analytics, roles: ["admin", "manager"] },
    { key: "settings", label: "Settings", icon: Icon.Settings, roles: ["admin", "manager", "editor"] },
  ];

  const visibleNav = navItems.filter((n) => n.roles.includes(role));

  const SidebarContent = (
    <div className="h-full flex flex-col">
      {/* Brand */}
      <div className={cn("flex items-center gap-2.5 px-4 h-16 border-b border-slate-200/70 dark:border-slate-800/70", collapsed && "justify-center px-2")}>
        <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/30">
          <Icon.Logo width={20} height={20} />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white truncate">
              {brandName}
            </div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">
              {brandTagline}
            </div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-3 space-y-0.5">
        {visibleNav.map((item) => {
          const Active = page === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                onNavigate(item.key);
                setMobileOpen(false);
              }}
              className={cn(
                "group w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-all relative",
                Active
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100",
                collapsed && "justify-center px-0"
              )}
              title={collapsed ? item.label : undefined}
            >
              {Active && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-blue-500" />
              )}
              <item.icon
                width={18}
                height={18}
                className={cn(
                  "shrink-0",
                  Active ? "text-blue-600 dark:text-blue-400" : ""
                )}
              />
              {!collapsed && <span className="font-medium">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Footer / Profile */}
      <div className="p-2.5 border-t border-slate-200/70 dark:border-slate-800/70">
        {currentUser && (
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2 py-2",
              collapsed ? "justify-center" : ""
            )}
          >
            <Avatar user={currentUser} size={32} />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {currentUser.name}
                </div>
                <div className="text-[10px] text-slate-500 capitalize truncate">
                  {currentUser.role}
                </div>
              </div>
            )}
            {!collapsed && (
              <button
                onClick={logout}
                className="text-slate-400 hover:text-red-500 p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Sign out"
              >
                <Icon.Logout width={16} height={16} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0b1220]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:block shrink-0 border-r border-slate-200/70 dark:border-slate-800/70 bg-white/70 dark:bg-slate-900/40 backdrop-blur-md transition-all duration-300",
          collapsed ? "w-[68px]" : "w-[230px]"
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 fade-in">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 bottom-0 w-[260px] bg-white dark:bg-slate-900 border-r border-slate-200/70 dark:border-slate-800/70">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 px-4 md:px-6 flex items-center gap-3 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/70 dark:bg-slate-900/40 backdrop-blur-md">
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Icon.Menu width={20} height={20} />
          </button>
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="hidden md:inline-flex p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
          >
            <Icon.Menu width={18} height={18} />
          </button>

          <div className="flex-1 min-w-0">
            <h1 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white capitalize">
              {page}
            </h1>
          </div>

          {/* Quick add */}
          {(role === "admin" || role === "manager") && (
            <button
              onClick={onQuickAdd}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-600/20 hover:from-blue-500 hover:to-blue-700 active:scale-[0.98] transition-all"
            >
              <Icon.Plus width={14} height={14} />
              New order
            </button>
          )}

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            aria-label="Toggle theme"
            title="Toggle theme"
          >
            {theme === "dark" ? (
              <Icon.Sun width={18} height={18} />
            ) : (
              <Icon.Moon width={18} height={18} />
            )}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              className="relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              aria-label="Notifications"
            >
              <Icon.Bell width={18} height={18} />
              {unread > 0 && (
                <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-semibold flex items-center justify-center">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNotifOpen(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-[340px] glass-strong rounded-xl shadow-xl z-50 overflow-hidden slide-in-right">
                  <div className="px-4 py-3 border-b border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                    <div className="text-sm font-semibold">Notifications</div>
                    {notifications.length > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[380px] overflow-y-auto">
                    {notifications.length === 0 && (
                      <div className="text-xs text-slate-500 px-4 py-8 text-center">
                        You're all caught up 🎉
                      </div>
                    )}
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          if (n.orderId) onOpenOrder(n.orderId);
                          setNotifOpen(false);
                        }}
                        className={cn(
                          "w-full text-left px-4 py-3 border-b border-slate-200/40 dark:border-slate-700/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors flex gap-3",
                          !n.read && "bg-blue-50/50 dark:bg-blue-500/5"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 h-7 w-7 rounded-lg flex items-center justify-center shrink-0",
                            n.type === "danger" &&
                              "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300",
                            n.type === "warning" &&
                              "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300",
                            n.type === "info" &&
                              "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300",
                            n.type === "success" &&
                              "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300"
                          )}
                        >
                          {n.type === "danger" && <Icon.Warning width={14} height={14} />}
                          {n.type === "warning" && <Icon.Clock width={14} height={14} />}
                          {n.type === "info" && <Icon.Bell width={14} height={14} />}
                          {n.type === "success" && <Icon.CheckCircle width={14} height={14} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {n.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {n.message}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">
                            {relativeTime(n.createdAt)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Profile menu */}
          <div className="relative">
            <button
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="p-0.5 rounded-full hover:ring-2 hover:ring-blue-500/30 transition-all"
            >
              <Avatar user={currentUser || undefined} size={32} />
            </button>
            {profileOpen && currentUser && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setProfileOpen(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-56 glass-strong rounded-xl shadow-xl z-50 overflow-hidden slide-in-right">
                  <div className="px-4 py-3 border-b border-slate-200/60 dark:border-slate-700/60">
                    <div className="text-sm font-semibold truncate">
                      {currentUser.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {currentUser.email}
                    </div>
                    <div className="mt-1.5 inline-flex text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300 font-semibold">
                      {currentUser.role}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      onNavigate("settings");
                      setProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-100/70 dark:hover:bg-slate-800/40 text-left"
                  >
                    <Icon.Settings width={16} height={16} />
                    Settings
                  </button>
                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-100/70 dark:hover:bg-slate-800/40 text-left text-red-600 dark:text-red-400"
                  >
                    <Icon.Logout width={16} height={16} />
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 fade-in">{children}</main>
      </div>
    </div>
  );
}
