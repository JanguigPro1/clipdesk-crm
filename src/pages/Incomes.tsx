import { useEffect, useMemo, useState } from "react";
import { useApp } from "../store/AppContext";
import { Badge, Button, Card, Input, Select, Textarea } from "../components/ui";
import { Icon } from "../components/Icons";
import { fmtCurrency, fmtDate, fmtDateInput } from "../utils/format";
import type { IncomeCategory } from "../types";

const isoFromInput = (value: string) => new Date(`${value}T12:00:00`).toISOString();

export default function Incomes() {
  const { incomes, incomeCategories, createIncome, deleteIncome, saveIncomeCategories } = useApp();
  const [form, setForm] = useState({
    title: "",
    amount: 0,
    categoryId: incomeCategories[0]?.id || "",
    date: new Date().toISOString(),
    notes: "",
  });
  const [newCategory, setNewCategory] = useState({ name: "", color: "#10b981" });
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (!form.categoryId && incomeCategories[0]?.id) {
      setForm((current) => ({ ...current, categoryId: incomeCategories[0].id }));
    }
  }, [incomeCategories, form.categoryId]);

  const total = incomes.reduce((sum, income) => sum + income.amount, 0);
  const monthTotal = incomes
    .filter((income) => {
      const d = new Date(income.date);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, income) => sum + income.amount, 0);

  const byCategory = useMemo(() => incomeCategories.map((category) => ({
    category,
    total: incomes.filter((income) => income.categoryId === category.id).reduce((sum, income) => sum + income.amount, 0),
  })), [incomes, incomeCategories]);

  const addCategory = () => {
    const name = newCategory.name.trim();
    if (!name) return;
    if (incomeCategories.some((cat) => cat.name.toLowerCase() === name.toLowerCase())) return;
    const category: IncomeCategory = {
      id: `inc-cat-${Date.now()}`,
      name,
      color: newCategory.color,
      createdAt: new Date().toISOString(),
    };
    saveIncomeCategories([...incomeCategories, category]);
    setForm((current) => ({ ...current, categoryId: category.id }));
    setNewCategory({ name: "", color: "#10b981" });
  };

  const editCategory = (category: IncomeCategory) => {
    setEditingCategoryId(category.id);
    setNewCategory({ name: category.name, color: category.color });
  };

  const saveCategory = () => {
    const name = newCategory.name.trim();
    if (!name || !editingCategoryId) return;
    saveIncomeCategories(
      incomeCategories.map((category) =>
        category.id === editingCategoryId
          ? { ...category, name, color: newCategory.color }
          : category
      )
    );
    setEditingCategoryId(null);
    setNewCategory({ name: "", color: "#10b981" });
  };

  const removeCategory = (id: string) => {
    if (incomeCategories.length <= 1) {
      alert("Keep at least one income category.");
      return;
    }
    if (!confirm("Delete this category? Income using it will move to another category.")) return;
    saveIncomeCategories(incomeCategories.filter((category) => category.id !== id));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.categoryId || form.amount <= 0) return;
    createIncome({ ...form, title: form.title.trim(), amount: Number(form.amount) });
    setForm({ title: "", amount: 0, categoryId: form.categoryId, date: new Date().toISOString(), notes: "" });
  };

  const getCategory = (id: string) => incomeCategories.find((cat) => cat.id === id);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">This month</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{fmtCurrency(monthTotal)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">All income</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{fmtCurrency(total)}</div>
        </Card>
        <Card className="p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Categories</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{incomeCategories.length}</div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-100">Add income</h3>
          <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
            <Input label="Income title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Fiverr order payment" required />
            <Input label="Amount" type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value || 0) })} required />
            <Select label="Category" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {incomeCategories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </Select>
            <Input label="Date" type="date" value={fmtDateInput(form.date)} onChange={(e) => setForm({ ...form, date: isoFromInput(e.target.value) })} />
            <div className="md:col-span-2"><Textarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional income details..." /></div>
            <div className="md:col-span-2 flex justify-end"><Button type="submit"><Icon.Plus width={14} height={14} /> Add income</Button></div>
          </form>
        </Card>

        <Card className="p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-100">
            {editingCategoryId ? "Edit category" : "Add category"}
          </h3>
          <div className="space-y-3">
            <Input label="Category name" value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} placeholder="e.g. Bonus" />
            <Input label="Color" type="color" value={newCategory.color} onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })} className="!h-11 !p-1" />
            <Button onClick={editingCategoryId ? saveCategory : addCategory} className="w-full">
              {editingCategoryId ? <Icon.Check width={14} height={14} /> : <Icon.Plus width={14} height={14} />}
              {editingCategoryId ? "Save category" : "Add category"}
            </Button>
            {editingCategoryId && (
              <Button
                variant="ghost"
                onClick={() => {
                  setEditingCategoryId(null);
                  setNewCategory({ name: "", color: "#10b981" });
                }}
                className="w-full"
              >
                Cancel edit
              </Button>
            )}
          </div>
          <div className="mt-5 space-y-2">
            {byCategory.map(({ category, total }) => (
              <div key={category.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2 py-2 text-sm dark:border-slate-700">
                <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: category.color }} />{category.name}</span>
                <div className="flex items-center gap-1">
                  <span className="mr-1 font-semibold text-slate-800 dark:text-slate-100">{fmtCurrency(total)}</span>
                  <Button variant="ghost" size="icon" onClick={() => editCategory(category)}><Icon.Edit width={14} height={14} /></Button>
                  <Button variant="ghost" size="icon" onClick={() => removeCategory(category.id)}><Icon.Trash width={14} height={14} /></Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200/70 px-5 py-4 dark:border-slate-700/60"><h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Income list</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200/70 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-700/60"><th className="px-5 py-3 font-medium">Income</th><th className="px-5 py-3 font-medium">Category</th><th className="px-5 py-3 font-medium">Date</th><th className="px-5 py-3 text-right font-medium">Amount</th><th className="px-5 py-3 text-right font-medium">Action</th></tr></thead>
            <tbody>
              {incomes.map((income) => {
                const cat = income.categoryId ? getCategory(income.categoryId) : undefined;
                return <tr key={income.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/60"><td className="px-5 py-3"><div className="font-medium text-slate-800 dark:text-slate-100">{income.title}</div>{income.notes && <div className="text-xs text-slate-500">{income.notes}</div>}</td><td className="px-5 py-3">{cat && <Badge tone="gray"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cat.color }} /> {cat.name}</Badge>}</td><td className="px-5 py-3 text-slate-500">{fmtDate(income.date)}</td><td className="px-5 py-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">{fmtCurrency(income.amount)}</td><td className="px-5 py-3 text-right"><Button variant="ghost" size="sm" onClick={() => deleteIncome(income.id)}><Icon.Trash width={14} height={14} /> Delete</Button></td></tr>;
              })}
              {incomes.length === 0 && <tr><td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-500">No income yet. Add your first income above.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}