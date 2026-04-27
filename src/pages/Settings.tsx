import { useState } from "react";
import { useApp } from "../store/AppContext";
import { Avatar, Badge, Button, Card, Input, Modal, Select } from "../components/ui";
import { Icon } from "../components/Icons";
import type { ExpenseCategory, FiverrAccount, IncomeCategory, OrderLevel, OrderStatusConfig, OrderStyle, Role, SalesCloser } from "../types";
import { fmtDate } from "../utils/format";

export default function Settings() {
  const {
    currentUser,
    users,
    styles,
    statuses,
    accounts,
    closers,
    levels,
    expenseCategories,
    incomeCategories,
    createUser,
    deleteUser,
    updateUser,
    createStyle,
    updateStyle,
    deleteStyle,
    createStatus,
    updateStatus,
    deleteStatus,
    saveAccounts,
    saveClosers,
    saveLevels,
    brandName,
    brandTagline,
    setBrandName,
    setBrandTagline,
    saveExpenseCategories,
    saveIncomeCategories,
    theme,
    toggleTheme,
  } = useApp();
  const role = currentUser?.role;
  const canManageStyles = role === "admin" || role === "manager";
  const builtInStatusNames = new Set([
    "pending",
    "editing",
    "delivering",
    "revision",
    "complete",
    "lead",
  ]);

  const [open, setOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [editingStyle, setEditingStyle] = useState<OrderStyle | null>(null);
  const [editingStatus, setEditingStatus] = useState<OrderStatusConfig | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "editor" as Role,
  });
  const [styleForm, setStyleForm] = useState({
    name: "",
    color: "#3b82f6",
    description: "",
  });
  const [statusForm, setStatusForm] = useState({
    name: "",
    color: "#64748b",
    tone: "gray" as OrderStatusConfig["tone"],
    isCompleted: false,
  });
  const [accountForm, setAccountForm] = useState({ name: "", username: "" });
  const [closerForm, setCloserForm] = useState({ name: "" });
  const [levelForm, setLevelForm] = useState({ name: "", category: "Video Editing" });
  const [expenseCategoryForm, setExpenseCategoryForm] = useState({ name: "", color: "#64748b" });
  const [incomeCategoryForm, setIncomeCategoryForm] = useState({ name: "", color: "#10b981" });
  const [error, setError] = useState<string | null>(null);
  const [styleError, setStyleError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = await createUser(form as any);
    if (!r.ok) {
      setError(r.error || "Failed");
      return;
    }
    setForm({ name: "", email: "", password: "", role: "editor" });
    setOpen(false);
  };

  const onResetData = () => {
    if (
      confirm(
        "Reset ALL local UI data (theme, brand, token)? You'll be signed out."
      )
    ) {
      localStorage.clear();
      window.location.reload();
    }
  };

  const openNewStyle = () => {
    setEditingStyle(null);
    setStyleError(null);
    setStyleForm({ name: "", color: "#3b82f6", description: "" });
    setStyleOpen(true);
  };

  const openEditStyle = (style: OrderStyle) => {
    setEditingStyle(style);
    setStyleError(null);
    setStyleForm({
      name: style.name,
      color: style.color,
      description: style.description || "",
    });
    setStyleOpen(true);
  };

  const onSaveStyle = async (e: React.FormEvent) => {
    e.preventDefault();
    setStyleError(null);
    try {
      if (editingStyle) {
        await updateStyle(editingStyle.id, styleForm);
        setStyleOpen(false);
        return;
      }
      await createStyle(styleForm);
      setStyleOpen(false);
    } catch (error: any) {
      setStyleError(error?.message || "Could not save style");
    }
  };

  const openNewStatus = () => {
    setEditingStatus(null);
    setStatusError(null);
    setStatusForm({ name: "", color: "#64748b", tone: "gray", isCompleted: false });
    setStatusOpen(true);
  };

  const openEditStatus = (status: OrderStatusConfig) => {
    setEditingStatus(status);
    setStatusError(null);
    setStatusForm({
      name: status.name,
      color: status.color,
      tone: status.tone,
      isCompleted: status.isCompleted,
    });
    setStatusOpen(true);
  };

  const onSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusError(null);
    const normalizedName = statusForm.name.trim().replace(/\s+/g, " ");
    const duplicate = statuses.some(
      (status) =>
        status.id !== editingStatus?.id &&
        status.name.trim().toLowerCase() === normalizedName.toLowerCase()
    );
    if (duplicate) {
      setStatusError("A status with this name already exists.");
      return;
    }
    const payload = {
      ...statusForm,
      name: normalizedName,
      isCompleted: editingStatus?.id === "status-complete" || normalizedName.toLowerCase() === "complete",
    };
    try {
      if (editingStatus) {
        await updateStatus(editingStatus.id, payload);
        setStatusOpen(false);
        return;
      }
      await createStatus(payload);
      setStatusOpen(false);
    } catch (error: any) {
      setStatusError(error?.message || "Could not save status");
    }
  };

  const addAccount = () => {
    if (!accountForm.name.trim() || !accountForm.username.trim()) return;
    saveAccounts([
      ...accounts,
      {
        id: `acct-${Date.now()}`,
        name: accountForm.name.trim(),
        username: accountForm.username.trim(),
        createdAt: new Date().toISOString(),
      },
    ]);
    setAccountForm({ name: "", username: "" });
  };

  const editAccount = (account: FiverrAccount) => {
    const name = prompt("Account name", account.name);
    if (!name?.trim()) return;
    const username = prompt("Fiverr username", account.username) || "";
    saveAccounts(
      accounts.map((item) =>
        item.id === account.id ? { ...item, name: name.trim(), username: username.trim() } : item
      )
    );
  };

  const addCloser = () => {
    if (!closerForm.name.trim()) return;
    saveClosers([...closers, { id: `closer-${Date.now()}`, name: closerForm.name.trim(), createdAt: new Date().toISOString() }]);
    setCloserForm({ name: "" });
  };

  const editCloser = (closer: SalesCloser) => {
    const name = prompt("Sale made by name", closer.name);
    if (!name?.trim()) return;
    saveClosers(closers.map((item) => (item.id === closer.id ? { ...item, name: name.trim() } : item)));
  };

  const addLevel = () => {
    if (!levelForm.name.trim() || !levelForm.category.trim()) return;
    saveLevels([
      ...levels,
      { id: `level-${Date.now()}`, name: levelForm.name.trim(), category: levelForm.category.trim(), createdAt: new Date().toISOString() },
    ]);
    setLevelForm({ name: "", category: "Video Editing" });
  };

  const addExpenseCategory = () => {
    const name = expenseCategoryForm.name.trim();
    if (!name) return;
    if (expenseCategories.some((cat) => cat.name.toLowerCase() === name.toLowerCase())) return;
    const category: ExpenseCategory = {
      id: `exp-cat-${Date.now()}`,
      name,
      color: expenseCategoryForm.color,
      createdAt: new Date().toISOString(),
    };
    saveExpenseCategories([...expenseCategories, category]);
    setExpenseCategoryForm({ name: "", color: "#64748b" });
  };

  const editExpenseCategory = (category: ExpenseCategory) => {
    const name = prompt("Expense category name", category.name);
    if (!name?.trim()) return;
    const color = prompt("Category color", category.color) || category.color;
    saveExpenseCategories(
      expenseCategories.map((cat) =>
        cat.id === category.id ? { ...cat, name: name.trim(), color: color.trim() } : cat
      )
    );
  };

  const addIncomeCategory = () => {
    const name = incomeCategoryForm.name.trim();
    if (!name) return;
    if (incomeCategories.some((cat) => cat.name.toLowerCase() === name.toLowerCase())) return;
    const category: IncomeCategory = { id: `inc-cat-${Date.now()}`, name, color: incomeCategoryForm.color, createdAt: new Date().toISOString() };
    saveIncomeCategories([...incomeCategories, category]);
    setIncomeCategoryForm({ name: "", color: "#10b981" });
  };

  const editIncomeCategory = (category: IncomeCategory) => {
    const name = prompt("Income category name", category.name);
    if (!name?.trim()) return;
    const color = prompt("Category color", category.color) || category.color;
    saveIncomeCategories(incomeCategories.map((cat) => cat.id === category.id ? { ...cat, name: name.trim(), color: color.trim() } : cat));
  };

  const editLevel = (level: OrderLevel) => {
    const name = prompt("Level name", level.name);
    if (!name?.trim()) return;
    const category = prompt("Category", level.category) || level.category;
    saveLevels(
      levels.map((item) =>
        item.id === level.id ? { ...item, name: name.trim(), category: category.trim() } : item
      )
    );
  };

  const updateProfileName = () => {
    if (!currentUser) return;
    const name = prompt("Display name", currentUser.name);
    if (!name?.trim()) return;
    updateUser(currentUser.id, { name: name.trim() });
  };

  return (
    <div className="space-y-4 max-w-4xl">
      {/* Profile */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Your profile
        </h3>
        {currentUser && (
          <div className="mt-4 flex items-center gap-4">
            <Avatar user={currentUser} size={56} />
            <div className="flex-1">
              <div className="text-base font-semibold">{currentUser.name}</div>
              <div className="text-xs text-slate-500">{currentUser.email}</div>
              <Badge tone="blue" className="mt-1.5 capitalize">
                {currentUser.role}
              </Badge>
            </div>
            <Button variant="outline" onClick={updateProfileName}>
              <Icon.Edit width={14} height={14} /> Change name
            </Button>
          </div>
        )}
      </Card>

      {/* Branding */}
      {canManageStyles && (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Branding
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Change the app name and tagline shown in the sidebar.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="App name"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="ClipDesk"
            />
            <Input
              label="Tagline"
              value={brandTagline}
              onChange={(e) => setBrandTagline(e.target.value)}
              placeholder="Agency CRM"
            />
          </div>
        </Card>
      )}

      {/* Appearance */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Appearance
        </h3>
        <div className="mt-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">Theme</div>
            <div className="text-xs text-slate-500">
              Currently: {theme === "dark" ? "Dark" : "Light"}
            </div>
          </div>
          <Button variant="outline" onClick={toggleTheme}>
            {theme === "dark" ? (
              <>
                <Icon.Sun width={14} height={14} /> Switch to Light
              </>
            ) : (
              <>
                <Icon.Moon width={14} height={14} /> Switch to Dark
              </>
            )}
          </Button>
        </div>
      </Card>

      {/* Styles (admin + manager) */}
      {canManageStyles && (
        <Card className="p-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Order styles
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Add, edit, or remove the styles that can be assigned to orders.
              </p>
            </div>
            <Button onClick={openNewStyle}>
              <Icon.Plus width={14} height={14} /> Add style
            </Button>
          </div>

          <div className="mt-4 grid sm:grid-cols-2 gap-3">
            {styles.map((style) => (
              <div
                key={style.id}
                className="rounded-xl border border-slate-200 bg-white/60 p-3 dark:border-slate-700 dark:bg-slate-900/40"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="mt-1 h-3 w-3 rounded-full ring-4 ring-slate-100 dark:ring-slate-800"
                    style={{ backgroundColor: style.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {style.name}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                      {style.description || "No description"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEditStyle(style)}>
                      <Icon.Edit width={15} height={15} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={async () => {
                        if (confirm(`Delete style "${style.name}"? Orders using it will be moved to another style.`)) {
                          try {
                            await deleteStyle(style.id);
                          } catch (error: any) {
                            alert(error?.message || "Could not delete style");
                          }
                        }
                      }}
                    >
                      <Icon.Trash width={15} height={15} />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Statuses (admin + manager) */}
      {canManageStyles && (
        <Card className="p-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Status management
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Keep statuses unique. Built-in statuses stay minimal; custom statuses can be added without duplicates.
              </p>
            </div>
            <Button onClick={openNewStatus}>
              <Icon.Plus width={14} height={14} /> Add New Status
            </Button>
          </div>

          <div className="mt-4 space-y-2">
            {statuses.map((status) => (
              <div
                key={status.id}
                className="rounded-xl border border-slate-200 bg-white/60 p-3 dark:border-slate-700 dark:bg-slate-900/40"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 rounded-full ring-4 ring-slate-100 dark:ring-slate-800"
                    style={{ backgroundColor: status.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {status.name}
                      </div>
                      {builtInStatusNames.has(status.name.toLowerCase()) && (
                        <Badge tone="gray">Built-in</Badge>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">{status.color}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEditStatus(status)}>
                      <Icon.Edit width={15} height={15} />
                    </Button>
                    {!builtInStatusNames.has(status.name.toLowerCase()) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={async () => {
                          if (confirm(`Delete status "${status.name}"? Orders using it will be moved to another status.`)) {
                            try {
                              await deleteStatus(status.id);
                            } catch (error: any) {
                              alert(error?.message || "Could not delete status");
                            }
                          }
                        }}
                      >
                        <Icon.Trash width={15} height={15} />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {canManageStyles && (
        <div className="grid lg:grid-cols-3 gap-4">
          <EditableListCard
            title="Fiverr Accounts"
            description="Accounts used when orders are sold."
            addLabel="Add account"
            onAdd={addAccount}
            addForm={
              <div className="grid gap-2 sm:grid-cols-[1fr,1fr,auto]">
                <Input
                  placeholder="Account name"
                  value={accountForm.name}
                  onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                />
                <Input
                  placeholder="Fiverr username"
                  value={accountForm.username}
                  onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value })}
                />
                <Button onClick={addAccount}>Add</Button>
              </div>
            }
            items={accounts.map((account) => ({
              id: account.id,
              title: account.name,
              subtitle: account.username,
              onEdit: () => editAccount(account),
              onDelete: () => saveAccounts(accounts.filter((item) => item.id !== account.id)),
            }))}
          />
          <EditableListCard
            title="Sale Made By"
            description="Track who closed each deal."
            addLabel="Add closer"
            onAdd={addCloser}
            addForm={
              <div className="grid gap-2 sm:grid-cols-[1fr,auto]">
                <Input
                  placeholder="Closer name"
                  value={closerForm.name}
                  onChange={(e) => setCloserForm({ name: e.target.value })}
                />
                <Button onClick={addCloser}>Add</Button>
              </div>
            }
            items={closers.map((closer) => ({
              id: closer.id,
              title: closer.name,
              subtitle: "Closer",
              onEdit: () => editCloser(closer),
              onDelete: () => saveClosers(closers.filter((item) => item.id !== closer.id)),
            }))}
          />
          <EditableListCard
            title="Levels system"
            description="Separate from video styles."
            addLabel="Add level"
            onAdd={addLevel}
            addForm={
              <div className="grid gap-2 sm:grid-cols-[1fr,1fr,auto]">
                <Input
                  placeholder="Level name"
                  value={levelForm.name}
                  onChange={(e) => setLevelForm({ ...levelForm, name: e.target.value })}
                />
                <Input
                  placeholder="Category"
                  value={levelForm.category}
                  onChange={(e) => setLevelForm({ ...levelForm, category: e.target.value })}
                />
                <Button onClick={addLevel}>Add</Button>
              </div>
            }
            items={levels.map((level) => ({
              id: level.id,
              title: level.name,
              subtitle: level.category,
              onEdit: () => editLevel(level),
              onDelete: () => saveLevels(levels.filter((item) => item.id !== level.id)),
            }))}
          />
          <EditableListCard
            title="Expense Categories"
            description="Used on the Expenses page."
            addLabel="Add category"
            onAdd={addExpenseCategory}
            addForm={
              <div className="grid gap-2 sm:grid-cols-[1fr,110px,auto]">
                <Input
                  placeholder="Expense category"
                  value={expenseCategoryForm.name}
                  onChange={(e) => setExpenseCategoryForm({ ...expenseCategoryForm, name: e.target.value })}
                />
                <Input
                  type="color"
                  value={expenseCategoryForm.color}
                  onChange={(e) => setExpenseCategoryForm({ ...expenseCategoryForm, color: e.target.value })}
                  className="!h-10 !p-1"
                />
                <Button onClick={addExpenseCategory}>Add</Button>
              </div>
            }
            items={expenseCategories.map((category) => ({
              id: category.id,
              title: category.name,
              subtitle: category.color,
              onEdit: () => editExpenseCategory(category),
              onDelete: () =>
                saveExpenseCategories(
                  expenseCategories.filter((item) => item.id !== category.id)
                ),
            }))}
          />
          <EditableListCard
            title="Income Categories"
            description="Used on the Incomes page."
            addLabel="Add category"
            onAdd={addIncomeCategory}
            addForm={
              <div className="grid gap-2 sm:grid-cols-[1fr,110px,auto]">
                <Input
                  placeholder="Income category"
                  value={incomeCategoryForm.name}
                  onChange={(e) => setIncomeCategoryForm({ ...incomeCategoryForm, name: e.target.value })}
                />
                <Input
                  type="color"
                  value={incomeCategoryForm.color}
                  onChange={(e) => setIncomeCategoryForm({ ...incomeCategoryForm, color: e.target.value })}
                  className="!h-10 !p-1"
                />
                <Button onClick={addIncomeCategory}>Add</Button>
              </div>
            }
            items={incomeCategories.map((category) => ({
              id: category.id,
              title: category.name,
              subtitle: category.color,
              onEdit: () => editIncomeCategory(category),
              onDelete: () => saveIncomeCategories(incomeCategories.filter((item) => item.id !== category.id)),
            }))}
          />
        </div>
      )}

      {/* Users (admin only) */}
      {role === "admin" && (
        <Card className="p-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Team members
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Only admins can create or remove users.
              </p>
            </div>
            <Button onClick={() => setOpen(true)}>
              <Icon.Plus width={14} height={14} /> Add user
            </Button>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/60 -mx-5">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <Avatar user={u} size={36} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                    {u.name}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{u.email}</div>
                </div>
                <Badge
                  tone={
                    u.role === "admin"
                      ? "red"
                      : u.role === "manager"
                      ? "blue"
                      : "violet"
                  }
                  className="capitalize"
                >
                  {u.role}
                </Badge>
                <Select
                  value={u.role}
                  onChange={(e) =>
                    updateUser(u.id, { role: e.target.value as Role })
                  }
                  className="!h-8 !text-xs hidden sm:block !w-32"
                  disabled={u.id === currentUser?.id}
                >
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="editor">Editor</option>
                </Select>
                <span className="hidden md:block text-[11px] text-slate-400">
                  {fmtDate(u.createdAt)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if (confirm(`Remove ${u.name}?`)) deleteUser(u.id);
                  }}
                  disabled={u.id === currentUser?.id}
                  title={
                    u.id === currentUser?.id
                      ? "You can't delete yourself"
                      : "Remove user"
                  }
                >
                  <Icon.Trash width={16} height={16} />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Danger zone */}
      <Card className="p-5 border border-red-200/60 dark:border-red-500/30">
        <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
          Reset workspace data
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-md">
          Re-seed the local database with fresh demo data. Useful when exploring
          the product. Only affects your local browser.
        </p>
        <Button variant="danger" className="mt-3" onClick={onResetData}>
          <Icon.Reset width={14} height={14} /> Reset all data
        </Button>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add new user"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={onCreate}>Create user</Button>
          </>
        }
      >
        <form onSubmit={onCreate} className="space-y-3">
          <Input
            label="Full name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Input
            label="Password"
            type="text"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            hint="Minimum 6 characters"
            minLength={6}
          />
          <Select
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
          >
            <option value="editor">Editor — only sees assigned orders</option>
            <option value="manager">Manager — full order/editor access</option>
            <option value="admin">Admin — full access incl. users</option>
          </Select>
          {error && (
            <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={styleOpen}
        onClose={() => setStyleOpen(false)}
        title={editingStyle ? "Edit style" : "Add style"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setStyleOpen(false)}>
              Cancel
            </Button>
            <Button onClick={onSaveStyle}>{editingStyle ? "Save style" : "Create style"}</Button>
          </>
        }
      >
        <form onSubmit={onSaveStyle} className="space-y-3">
          <Input
            label="Style name"
            value={styleForm.name}
            onChange={(e) => setStyleForm({ ...styleForm, name: e.target.value })}
            required
            placeholder="e.g. Color grading, Subtitles, Motion graphics"
          />
          <div className="grid grid-cols-[90px,1fr] gap-3 items-end">
            <Input
              label="Color"
              type="color"
              value={styleForm.color}
              onChange={(e) => setStyleForm({ ...styleForm, color: e.target.value })}
              className="!p-1"
            />
            <Input
              label="Description"
              value={styleForm.description}
              onChange={(e) =>
                setStyleForm({ ...styleForm, description: e.target.value })
              }
              placeholder="Short internal description"
            />
          </div>
          {styleError && (
            <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-2">
              {styleError}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        title={editingStatus ? "Edit status" : "Add status"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setStatusOpen(false)}>
              Cancel
            </Button>
            <Button onClick={onSaveStatus}>
              {editingStatus ? "Save status" : "Create status"}
            </Button>
          </>
        }
      >
        <form onSubmit={onSaveStatus} className="space-y-3">
          <Input
            label="Status name"
            value={statusForm.name}
            onChange={(e) => setStatusForm({ ...statusForm, name: e.target.value })}
            required
            placeholder="e.g. Uploading, Review, Ready to deliver"
          />
          <Input
            label="Color"
            type="color"
            value={statusForm.color}
            onChange={(e) => setStatusForm({ ...statusForm, color: e.target.value })}
            className="!h-12 !p-1"
          />
          <p className="text-xs text-slate-500">
            Duplicate names are blocked using a lowercase, trimmed comparison.
          </p>
          {statusError && (
            <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-2">
              {statusError}
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}

function EditableListCard({
  title,
  description,
  addLabel,
  onAdd,
  addForm,
  items,
}: {
  title: string;
  description: string;
  addLabel: string;
  onAdd: () => void;
  addForm?: React.ReactNode;
  items: {
    id: string;
    title: string;
    subtitle: string;
    onEdit: () => void;
    onDelete: () => void | Promise<void>;
  }[];
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        </div>
        {!addForm && (
          <Button size="sm" onClick={onAdd}>
            <Icon.Plus width={13} height={13} /> {addLabel}
          </Button>
        )}
      </div>
      {addForm && <div className="mt-4">{addForm}</div>}
      <div className="mt-4 space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white/60 px-3 py-2 dark:border-slate-700 dark:bg-slate-900/40"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                {item.title}
              </div>
              <div className="truncate text-xs text-slate-500">{item.subtitle}</div>
            </div>
            <Button variant="ghost" size="icon" onClick={item.onEdit}>
              <Icon.Edit width={14} height={14} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                if (confirm(`Delete "${item.title}"?`)) item.onDelete();
              }}
            >
              <Icon.Trash width={14} height={14} />
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
