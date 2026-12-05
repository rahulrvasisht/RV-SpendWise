"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Target,
  Settings,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Menu,
  Trash2,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

// ---------------- TYPES ----------------

type TransactionType = "income" | "expense";

type Label = {
  id: string;
  name: string;
  color: string;
};

type Transaction = {
  id: string;
  name: string;
  category: string;
  date: string;
  amount: number;
  type: TransactionType;
  labels: Label[];
};

// ---------------- CONSTANTS ----------------

const expenseCategories = [
  "Food & Dining",
  "Transportation",
  "Shopping",
  "Housing",
  "Bills & Utilities",
  "Entertainment",
  "Healthcare",
  "Education",
  "Travel",
  "Other",
];

const incomeCategories = [
  "Salary",
  "Freelance",
  "Business",
  "Investments",
  "Bonus",
  "Gifts",
  "Other Income",
];

const defaultLabels = [
  { name: "Essential", color: "#22c55e" },
  { name: "Personal", color: "#8b5cf6" },
  { name: "Work", color: "#3b82f6" },
  { name: "Emergency", color: "#ef4444" },
  { name: "Recurring", color: "#f59e0b" },
  { name: "One Time", color: "#ec4899" },
  { name: "Family", color: "#06b6d4" },
  { name: "Investment", color: "#14b8a6" },
];

// ---------------- HELPERS ----------------

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function getMonthKey(date: string) {
  return date.slice(0, 7);
}

function getMonthLabel(month: string) {
  if (!month) return "Current month";

  const [year, monthNumber] = month.split("-").map(Number);

  return new Date(year, monthNumber - 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function getTodayDate() {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "object" && error !== null) {
    const details = error as Record<string, unknown>;

    const parts = [details.message, details.details, details.hint, details.code]
      .filter((value) => typeof value === "string" && value.trim().length > 0)
      .map(String);

    if (parts.length > 0) return parts.join(" | ");

    try {
      return JSON.stringify(error);
    } catch {
      return "Unknown Supabase error.";
    }
  }

  return String(error);
}

// ---------------- SIDEBAR ----------------

type SidebarProps = {
  mobileOpen: boolean;
  onMobileClose: () => void;
};

function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const navigation = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard },
    { label: "Transactions", href: "/transactions", icon: ArrowLeftRight },
    { label: "Budgets", href: "/budgets", icon: Wallet },
    { label: "Analytics", href: "/analytics", icon: ChartNoAxesCombined },
    { label: "Savings Goals", href: "/savings", icon: Target },
  ];

  const SidebarContent = () => (
    <>
      <div className="mb-12 flex flex-col items-center gap-3">
        <Image
          src="/rvws-logo.png"
          alt="RV Since 2026 Logo"
          width={314}
          height={393}
          priority
          className="h-auto w-32 object-contain"
        />

        <div className="text-center">
          <h1 className="text-xl font-bold">RV SpendWise</h1>
          <p className="text-xs text-gray-500">Personal Finance</p>
        </div>
      </div>

      <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">
        Main Menu
      </p>

      <nav className="space-y-2">
        {navigation.map((item, index) => {
          const Icon = item.icon;

          return (
            <a
              key={item.label}
              href={item.href}
              onClick={onMobileClose}
              aria-current={index === 0 ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                index === 0
                  ? "bg-violet-600 text-white"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={19} />
              {item.label}
            </a>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-white/10 pt-6">
        <div className="flex items-center gap-3 text-sm text-gray-400">
          <Settings size={19} />
          Settings
        </div>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden min-h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#10111b] p-6 lg:flex">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={onMobileClose}
            className="absolute inset-0 h-full w-full bg-black/70"
          />

          <aside
            id="mobile-navigation"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col overflow-y-auto border-r border-white/10 bg-[#10111b] p-6 shadow-2xl"
          >
            <div className="mb-6 flex justify-end">
              <button
                type="button"
                onClick={onMobileClose}
                aria-label="Close menu"
                className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
              >
                <X size={22} />
              </button>
            </div>

            <SidebarContent />
          </aside>
        </div>
      )}
    </>
  );
}

// ---------------- SUMMARY CARD ----------------

function SummaryCard({
  title,
  amount,
  positive,
}: {
  title: string;
  amount: string;
  positive: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#171824] p-5">
      <p className="text-sm text-gray-400">{title}</p>

      <h2 className="mt-3 break-words text-2xl font-bold">{amount}</h2>

      <div className="mt-3 flex items-center gap-2 text-xs">
        {positive ? (
          <ArrowUpRight size={15} className="text-emerald-400" />
        ) : (
          <ArrowDownRight size={15} className="text-rose-400" />
        )}

        <span className="text-gray-400">Selected period</span>
      </div>
    </div>
  );
}

// ---------------- CHART ----------------

function DashboardChart({
  data,
}: {
  data: { month: string; income: number; expenses: number }[];
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#171824] p-5">
      <h3 className="font-semibold">Financial Overview</h3>

      <p className="mt-1 text-xs text-gray-500">Income vs Expenses</p>

      <div className="mt-6 h-64 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">
            Add transactions to view your analytics.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>

                <linearGradient
                  id="expenseGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#f472b6" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid stroke="#ffffff10" vertical={false} />

              <XAxis
                dataKey="month"
                stroke="#71717a"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
              />

              <YAxis
                stroke="#71717a"
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `₹${value / 1000}k`}
              />

              <Tooltip
                contentStyle={{
                  background: "#202130",
                  border: "1px solid #38384a",
                  borderRadius: "12px",
                  color: "#fff",
                }}
                formatter={(value) => [formatCurrency(Number(value)), ""]}
              />

              <Area
                type="monotone"
                dataKey="income"
                stroke="#a78bfa"
                strokeWidth={3}
                fill="url(#incomeGradient)"
              />

              <Area
                type="monotone"
                dataKey="expenses"
                stroke="#f472b6"
                strokeWidth={3}
                fill="url(#expenseGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

// ---------------- MAIN DASHBOARD ----------------

export default function Home() {
  const router = useRouter();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Transaction form
  const [isTransactionOpen, setIsTransactionOpen] = useState(false);
  const [transactionType, setTransactionType] =
    useState<TransactionType>("expense");

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food & Dining");
  const [date, setDate] = useState("");
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Custom label form
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("#8B5CF6");
  const [isAddingLabel, setIsAddingLabel] = useState(false);

  // Filters
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedLabelFilter, setSelectedLabelFilter] = useState("all");

  // User-defined monthly budget
  const [budget, setBudget] = useState<number | null>(null);
  const [budgetInput, setBudgetInput] = useState("");
  const [isSavingBudget, setIsSavingBudget] = useState(false);

  // Current month is initialized on the client
  const [currentMonthKey, setCurrentMonthKey] = useState("");

  // Reset
  const [isResetting, setIsResetting] = useState(false);

  // Mobile navigation
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // ---------------- CLIENT DATE INITIALIZATION ----------------

  useEffect(() => {
    const today = getTodayDate();

    setDate(today);
    setCurrentMonthKey(getMonthKey(today));
  }, []);

  // ---------------- LOAD DATA ----------------

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function loadData() {
      try {
        setErrorMessage("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        // Redirect visitors who do not have an active session.
        if (!user || authError?.name === "AuthSessionMissingError") {
          router.replace("/login");
          return;
        }

        // Show other genuine authentication errors.
        if (authError) {
          throw authError;
        }

        // Load this user's saved monthly budget
        const { data: budgetData, error: budgetError } = await supabase
          .from("user_budgets")
          .select("monthly_budget")
          .eq("user_id", user.id)
          .maybeSingle();

        if (budgetError) {
          throw new Error(
            `Loading monthly budget failed: ${getErrorMessage(budgetError)}`,
          );
        }

        if (!cancelled) {
          if (budgetData) {
            const savedBudget = Number(budgetData.monthly_budget);

            if (Number.isFinite(savedBudget) && savedBudget > 0) {
              setBudget(savedBudget);
              setBudgetInput(String(savedBudget));
            } else {
              setBudget(null);
              setBudgetInput("");
            }
          } else {
            setBudget(null);
            setBudgetInput("");
          }
        }

        // Create default labels if they do not exist
        const { error: seedError } = await supabase.from("labels").upsert(
          defaultLabels.map((label) => ({
            user_id: user.id,
            name: label.name,
            color: label.color,
          })),
          {
            onConflict: "user_id,name",
            ignoreDuplicates: true,
          },
        );

        if (seedError) {
          throw new Error(`Labels setup failed: ${getErrorMessage(seedError)}`);
        }

        const { data: labelData, error: labelError } = await supabase
          .from("labels")
          .select("id, name, color")
          .order("name");

        if (labelError) {
          throw new Error(
            `Loading labels failed: ${getErrorMessage(labelError)}`,
          );
        }

        const loadedLabels: Label[] = (labelData ?? []).map((item) => ({
          id: item.id,
          name: item.name,
          color: item.color,
        }));

        const { data: expenseData, error: expenseError } = await supabase
          .from("expenses")
          .select("id, description, amount, category, expense_date")
          .order("created_at", { ascending: false });

        if (expenseError) {
          throw new Error(
            `Loading expenses failed: ${getErrorMessage(expenseError)}`,
          );
        }

        const { data: incomeData, error: incomeError } = await supabase
          .from("incomes")
          .select("id, description, amount, category, income_date")
          .order("created_at", { ascending: false });

        if (incomeError) {
          throw new Error(
            `Loading income failed: ${getErrorMessage(incomeError)}`,
          );
        }

        const { data: linkData, error: linkError } = await supabase
          .from("transaction_labels")
          .select("expense_id, income_id, label_id");

        if (linkError) {
          throw new Error(
            `Loading transaction labels failed: ${getErrorMessage(linkError)}`,
          );
        }

        const loadedTransactions: Transaction[] = [
          ...(expenseData ?? []).map((item) => ({
            id: item.id,
            name: item.description,
            category: item.category,
            date: item.expense_date,
            amount: Number(item.amount),
            type: "expense" as const,
            labels: (linkData ?? [])
              .filter((link) => link.expense_id === item.id)
              .map((link) =>
                loadedLabels.find((label) => label.id === link.label_id),
              )
              .filter((label): label is Label => Boolean(label)),
          })),

          ...(incomeData ?? []).map((item) => ({
            id: item.id,
            name: item.description,
            category: item.category,
            date: item.income_date,
            amount: Number(item.amount),
            type: "income" as const,
            labels: (linkData ?? [])
              .filter((link) => link.income_id === item.id)
              .map((link) =>
                loadedLabels.find((label) => label.id === link.label_id),
              )
              .filter((label): label is Label => Boolean(label)),
          })),
        ];

        loadedTransactions.sort((a, b) => b.date.localeCompare(a.date));

        if (!cancelled) {
          setLabels(loadedLabels);
          setTransactions(loadedTransactions);
        }
      } catch (error: unknown) {
        console.error("Dashboard loading error:", error);

        if (!cancelled) {
          setErrorMessage(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // ---------------- SAVE MONTHLY BUDGET ----------------

  async function handleSaveBudget(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const numericBudget = Number(budgetInput.trim());

    if (
      !budgetInput.trim() ||
      !Number.isFinite(numericBudget) ||
      numericBudget <= 0
    ) {
      alert("Please enter a monthly budget greater than ₹0.");
      return;
    }

    setIsSavingBudget(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.replace("/login");
        return;
      }

      const { error } = await supabase.from("user_budgets").upsert(
        {
          user_id: user.id,
          monthly_budget: numericBudget,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

      if (error) throw error;

      setBudget(numericBudget);
      setBudgetInput(String(numericBudget));

      alert("Your monthly budget has been saved.");
    } catch (error: unknown) {
      console.error("Unable to save monthly budget:", error);

      const message = getErrorMessage(error);

      setErrorMessage(`Could not save monthly budget: ${message}`);

      alert(`Unable to save monthly budget: ${message}`);
    } finally {
      setIsSavingBudget(false);
    }
  }

  // ---------------- OPEN TRANSACTION FORM ----------------

  function openTransactionForm(type: TransactionType) {
    setTransactionType(type);
    setDescription("");
    setAmount("");

    setCategory(
      type === "expense" ? expenseCategories[0] : incomeCategories[0],
    );

    setDate(getTodayDate());
    setSelectedLabelIds([]);
    setIsTransactionOpen(true);
  }

  // ---------------- TOGGLE LABEL ----------------

  function toggleLabel(labelId: string) {
    setSelectedLabelIds((previous) =>
      previous.includes(labelId)
        ? previous.filter((id) => id !== labelId)
        : [...previous, labelId],
    );
  }

  // ---------------- ADD TRANSACTION ----------------

  async function handleAddTransaction(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const numericAmount = Number(amount);

    if (
      !description.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      !date
    ) {
      alert("Please enter valid transaction details.");
      return;
    }

    setIsSaving(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.replace("/login");
        return;
      }

      let savedTransaction: Transaction;

      if (transactionType === "expense") {
        const { data, error } = await supabase
          .from("expenses")
          .insert({
            description: description.trim(),
            amount: numericAmount,
            category,
            expense_date: date,
          })
          .select("id, description, amount, category, expense_date")
          .single();

        if (error) throw error;

        savedTransaction = {
          id: data.id,
          name: data.description,
          amount: Number(data.amount),
          category: data.category,
          date: data.expense_date,
          type: "expense",
          labels: [],
        };
      } else {
        const { data, error } = await supabase
          .from("incomes")
          .insert({
            description: description.trim(),
            amount: numericAmount,
            category,
            income_date: date,
          })
          .select("id, description, amount, category, income_date")
          .single();

        if (error) throw error;

        savedTransaction = {
          id: data.id,
          name: data.description,
          amount: Number(data.amount),
          category: data.category,
          date: data.income_date,
          type: "income",
          labels: [],
        };
      }

      if (selectedLabelIds.length > 0) {
        const relationshipRows = selectedLabelIds.map((labelId) => ({
          user_id: user.id,
          expense_id:
            transactionType === "expense" ? savedTransaction.id : null,
          income_id: transactionType === "income" ? savedTransaction.id : null,
          label_id: labelId,
        }));

        const { error: labelLinkError } = await supabase
          .from("transaction_labels")
          .insert(relationshipRows);

        if (labelLinkError) {
          throw new Error(
            `Transaction saved, but labels could not be attached: ${getErrorMessage(labelLinkError)}`,
          );
        }

        savedTransaction.labels = labels.filter((label) =>
          selectedLabelIds.includes(label.id),
        );
      }

      setTransactions((previous) => [savedTransaction, ...previous]);

      setIsTransactionOpen(false);
      setDescription("");
      setAmount("");
      setSelectedLabelIds([]);
    } catch (error: unknown) {
      console.error("Unable to save transaction:", error);
      alert(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  // ---------------- DELETE TRANSACTION ----------------

  async function handleDeleteTransaction(transaction: Transaction) {
    const confirmed = window.confirm(
      `Are you sure you want to delete this ${transaction.type}?`,
    );

    if (!confirmed) return;

    try {
      const supabase = createClient();

      if (transaction.type === "expense") {
        const { error } = await supabase
          .from("expenses")
          .delete()
          .eq("id", transaction.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("incomes")
          .delete()
          .eq("id", transaction.id);

        if (error) throw error;
      }

      setTransactions((previous) =>
        previous.filter((item) => item.id !== transaction.id),
      );
    } catch (error: unknown) {
      console.error("Unable to delete transaction:", error);
      alert(getErrorMessage(error));
    }
  }

  // ---------------- RESET ALL ----------------

  async function handleResetAll() {
    const confirmed = window.confirm(
      "WARNING: This will permanently delete ALL your income and expense records.\n\nYour custom labels will be kept.\n\nAre you sure?",
    );

    if (!confirmed) return;

    const finalConfirmation = window.confirm(
      "Final confirmation: Delete all your income and expense records?",
    );

    if (!finalConfirmation) return;

    setIsResetting(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.replace("/login");
        return;
      }

      const { error: linkError } = await supabase
        .from("transaction_labels")
        .delete()
        .eq("user_id", user.id);

      if (linkError) {
        throw new Error(
          `Could not reset transaction labels: ${getErrorMessage(linkError)}`,
        );
      }

      const { error: expenseError } = await supabase
        .from("expenses")
        .delete()
        .not("id", "is", null);

      if (expenseError) {
        throw new Error(
          `Could not delete expenses: ${getErrorMessage(expenseError)}`,
        );
      }

      const { error: incomeError } = await supabase
        .from("incomes")
        .delete()
        .not("id", "is", null);

      if (incomeError) {
        throw new Error(
          `Could not delete income: ${getErrorMessage(incomeError)}`,
        );
      }

      setTransactions([]);
      setSelectedMonth("all");
      setSelectedLabelFilter("all");
      setIsTransactionOpen(false);
      setDescription("");
      setAmount("");
      setCategory(expenseCategories[0]);
      setDate(getTodayDate());
      setSelectedLabelIds([]);

      alert("RV SpendWise has been successfully reset!");
    } catch (error: unknown) {
      console.error("Reset failed:", error);

      const message = getErrorMessage(error);

      setErrorMessage(`Reset failed: ${message}`);

      alert(`Unable to reset RV SpendWise:\n${message}`);
    } finally {
      setIsResetting(false);
    }
  }

  // ---------------- CREATE CUSTOM LABEL ----------------

  async function handleCreateLabel(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const cleanName = newLabelName.trim();

    if (!cleanName) {
      alert("Enter a label name.");
      return;
    }

    if (
      labels.some(
        (label) => label.name.toLowerCase() === cleanName.toLowerCase(),
      )
    ) {
      alert("This label already exists.");
      return;
    }

    setIsAddingLabel(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("labels")
        .insert({
          user_id: user.id,
          name: cleanName,
          color: newLabelColor,
        })
        .select("id, name, color")
        .single();

      if (error) throw error;

      setLabels((previous) =>
        [...previous, data].sort((a, b) => a.name.localeCompare(b.name)),
      );

      setNewLabelName("");
      setNewLabelColor("#8B5CF6");

      alert("Label created successfully!");
    } catch (error: unknown) {
      console.error("Unable to create label:", error);
      alert(getErrorMessage(error));
    } finally {
      setIsAddingLabel(false);
    }
  }

  // ---------------- FILTER TRANSACTIONS ----------------

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const matchesMonth =
        selectedMonth === "all" || getMonthKey(item.date) === selectedMonth;

      const matchesLabel =
        selectedLabelFilter === "all" ||
        item.labels.some((label) => label.id === selectedLabelFilter);

      return matchesMonth && matchesLabel;
    });
  }, [transactions, selectedMonth, selectedLabelFilter]);

  // ---------------- CALCULATE TOTALS ----------------

  const totalExpenses = filteredTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const totalIncome = filteredTransactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);

  const savings = totalIncome - totalExpenses;

  // ---------------- CATEGORY BREAKDOWN ----------------

  const categoryTotals = expenseCategories
    .map((item) => ({
      name: item,
      total: filteredTransactions
        .filter(
          (transaction) =>
            transaction.category === item && transaction.type === "expense",
        )
        .reduce((sum, transaction) => sum + transaction.amount, 0),
    }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  // ---------------- CHART DATA ----------------

  const chartData = useMemo(() => {
    const months = Array.from(
      new Set(transactions.map((item) => getMonthKey(item.date))),
    ).sort();

    return months.map((month) => {
      const monthTransactions = transactions.filter(
        (item) => getMonthKey(item.date) === month,
      );

      return {
        month: getMonthLabel(month),
        income: monthTransactions
          .filter((item) => item.type === "income")
          .reduce((sum, item) => sum + item.amount, 0),
        expenses: monthTransactions
          .filter((item) => item.type === "expense")
          .reduce((sum, item) => sum + item.amount, 0),
      };
    });
  }, [transactions]);

  // ---------------- MONTH OPTIONS ----------------

  const monthOptions = Array.from(
    new Set(transactions.map((item) => getMonthKey(item.date))),
  ).sort((a, b) => b.localeCompare(a));

  // ---------------- BUDGET TRACKING ----------------

  const currentMonthExpenses = transactions
    .filter(
      (item) =>
        item.type === "expense" &&
        currentMonthKey !== "" &&
        getMonthKey(item.date) === currentMonthKey,
    )
    .reduce((sum, item) => sum + item.amount, 0);

  const budgetPercentage =
    budget !== null && budget > 0
      ? Math.min((currentMonthExpenses / budget) * 100, 100)
      : 0;

  const budgetRemaining =
    budget !== null ? budget - currentMonthExpenses : null;

  // ---------------- LOADING ----------------

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0c0d14] text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
          <p className="text-sm text-gray-400">Loading RVWS tracker</p>
        </div>
      </main>
    );
  }

  // ---------------- RENDER ----------------

  return (
    <main className="flex min-h-screen bg-[#0c0d14] text-white">
      <Sidebar
        mobileOpen={isMobileMenuOpen}
        onMobileClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="min-w-0 flex-1">
        {/* HEADER */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0c0d14]/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              className="shrink-0 rounded-lg border border-white/10 bg-[#171824] p-2 text-white transition hover:bg-white/10 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold sm:text-xl">
                Dashboard
              </h1>
              <p className="text-xs text-gray-500">Your financial overview</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetAll}
            disabled={isResetting}
            className="shrink-0 rounded-lg border border-rose-500/30 px-3 py-2 text-xs text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-50"
          >
            {isResetting ? "Resetting..." : "Reset"}
          </button>
        </header>

        {/* DASHBOARD BODY */}
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
          {errorMessage && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
              {errorMessage}
            </div>
          )}

          {/* WELCOME */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-bold">Welcome to RV SpendWise</h2>
              <p className="mt-1 text-sm text-gray-400">
                Manage your income, expenses and savings.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openTransactionForm("income")}
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold transition hover:bg-emerald-500"
              >
                <Plus size={17} />
                Add Income
              </button>

              <button
                type="button"
                onClick={() => openTransactionForm("expense")}
                className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold transition hover:bg-violet-500"
              >
                <Plus size={17} />
                Add Expense
              </button>
            </div>
          </section>

          {/* FILTERS */}
          <section className="flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#171824] p-3 text-sm text-white outline-none focus:border-violet-500 sm:max-w-xs"
            >
              <option value="all">All months</option>
              {monthOptions.map((month) => (
                <option key={month} value={month}>
                  {getMonthLabel(month)}
                </option>
              ))}
            </select>

            <select
              value={selectedLabelFilter}
              onChange={(e) => setSelectedLabelFilter(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#171824] p-3 text-sm text-white outline-none focus:border-violet-500 sm:max-w-xs"
            >
              <option value="all">All labels</option>
              {labels.map((label) => (
                <option key={label.id} value={label.id}>
                  {label.name}
                </option>
              ))}
            </select>
          </section>

          {/* SUMMARY */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Total Income"
              amount={formatCurrency(totalIncome)}
              positive
            />

            <SummaryCard
              title="Total Expenses"
              amount={formatCurrency(totalExpenses)}
              positive={false}
            />

            <SummaryCard
              title="Net Savings"
              amount={formatCurrency(savings)}
              positive={savings >= 0}
            />

            <SummaryCard
              title="Monthly Budget"
              amount={budget === null ? "Not set" : formatCurrency(budget)}
              positive
            />
          </section>

          {/* USER-DEFINED MONTHLY BUDGET */}
          <section className="rounded-2xl border border-white/10 bg-[#171824] p-5">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div>
                <h3 className="font-semibold">Monthly Budget</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Set or update the amount you want to spend this month.
                </p>
              </div>

              <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs text-violet-300">
                {getMonthLabel(currentMonthKey)}
              </span>
            </div>

            <form
              onSubmit={handleSaveBudget}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative min-w-0 flex-1">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  ₹
                </span>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  placeholder="Enter your monthly budget"
                  aria-label="Monthly budget amount in rupees"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d14] py-3 pl-9 pr-4 text-sm text-white outline-none transition focus:border-violet-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingBudget || !budgetInput.trim()}
                className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingBudget
                  ? "Saving..."
                  : budget === null
                    ? "Set Budget"
                    : "Update Budget"}
              </button>
            </form>

            {budget === null ? (
              <div className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-center">
                <p className="text-sm font-medium text-gray-300">
                  You have not set a monthly budget yet.
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Enter an amount above to start tracking your monthly spending.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-gray-500">Spent this month</p>
                    <p className="mt-1 text-lg font-bold">
                      {formatCurrency(currentMonthExpenses)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-gray-500">Monthly limit</p>
                    <p className="mt-1 text-lg font-bold">
                      {formatCurrency(budget)}
                    </p>
                  </div>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all ${
                      currentMonthExpenses > budget
                        ? "bg-rose-500"
                        : "bg-violet-500"
                    }`}
                    style={{ width: `${budgetPercentage}%` }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-gray-400">
                    {budgetPercentage.toFixed(1)}% used
                  </span>

                  <span
                    className={
                      budgetRemaining !== null && budgetRemaining < 0
                        ? "font-semibold text-rose-400"
                        : "text-gray-400"
                    }
                  >
                    {budgetRemaining !== null && budgetRemaining < 0
                      ? `Over budget by ${formatCurrency(Math.abs(budgetRemaining))}`
                      : `Remaining: ${formatCurrency(budgetRemaining ?? 0)}`}
                  </span>
                </div>
              </>
            )}
          </section>

          {/* CHART */}
          <DashboardChart data={chartData} />

          {/* CATEGORY BREAKDOWN */}
          <section className="rounded-2xl border border-white/10 bg-[#171824] p-5">
            <h3 className="font-semibold">Expense Categories</h3>

            <p className="mt-1 text-xs text-gray-500">
              Category-wise spending for the selected period
            </p>

            {categoryTotals.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                No expenses found for this period.
              </p>
            ) : (
              <div className="mt-5 space-y-5">
                {categoryTotals.map((item) => {
                  const percentage =
                    totalExpenses > 0 ? (item.total / totalExpenses) * 100 : 0;

                  return (
                    <div key={item.name}>
                      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                        <span className="text-gray-300">{item.name}</span>
                        <span className="font-medium">
                          {formatCurrency(item.total)}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-violet-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* CUSTOM LABELS */}
          <section className="rounded-2xl border border-white/10 bg-[#171824] p-5">
            <h3 className="font-semibold">Manage Labels</h3>

            <p className="mt-1 text-xs text-gray-500">
              Create labels to organize your transactions.
            </p>

            <form
              onSubmit={handleCreateLabel}
              className="mt-5 flex flex-col gap-3 sm:flex-row"
            >
              <input
                value={newLabelName}
                onChange={(e) => setNewLabelName(e.target.value)}
                placeholder="New label name"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0c0d14] p-3 text-sm outline-none focus:border-violet-500"
              />

              <input
                type="color"
                value={newLabelColor}
                onChange={(e) => setNewLabelColor(e.target.value)}
                aria-label="Label color"
                className="h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-[#0c0d14] p-1 sm:w-16"
              />

              <button
                type="submit"
                disabled={isAddingLabel}
                className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-500 disabled:opacity-50"
              >
                {isAddingLabel ? "Creating..." : "Create Label"}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap gap-2">
              {labels.map((label) => (
                <span
                  key={label.id}
                  className="rounded-full border border-white/10 px-3 py-2 text-xs text-gray-300"
                >
                  <span
                    className="mr-2 inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: label.color }}
                  />
                  {label.name}
                </span>
              ))}
            </div>
          </section>

          {/* RECENT TRANSACTIONS */}
          <section className="rounded-2xl border border-white/10 bg-[#171824] p-5">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold">Recent Transactions</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Your latest income and expenses
                </p>
              </div>

              <span className="text-xs text-gray-500">
                {filteredTransactions.length} transactions
              </span>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="py-10 text-center">
                <Wallet size={32} className="mx-auto mb-3 text-gray-600" />
                <p className="text-sm text-gray-400">No transactions found.</p>
                <p className="mt-1 text-xs text-gray-500">
                  Add your first income or expense to get started.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTransactions.map((transaction) => (
                  <div
                    key={`${transaction.type}-${transaction.id}`}
                    className="flex flex-col gap-3 rounded-xl border border-white/5 bg-[#10111b] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          transaction.type === "income"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-rose-500/10 text-rose-400"
                        }`}
                      >
                        {transaction.type === "income" ? (
                          <ArrowDownRight size={20} />
                        ) : (
                          <ArrowUpRight size={20} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {transaction.name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {transaction.category} · {transaction.date}
                        </p>

                        {transaction.labels.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {transaction.labels.map((label) => (
                              <span
                                key={label.id}
                                className="rounded-full px-2 py-1 text-[10px]"
                                style={{
                                  color: label.color,
                                  backgroundColor: `${label.color}18`,
                                }}
                              >
                                {label.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span
                        className={`text-sm font-bold ${
                          transaction.type === "income"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {transaction.type === "income" ? "+" : "-"}
                        {formatCurrency(transaction.amount)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleDeleteTransaction(transaction)}
                        aria-label={`Delete ${transaction.name}`}
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* FOOTER */}
          <footer className="border-t border-white/10 py-5 text-center text-xs text-gray-600">
            RV SpendWise © 2026 · Personal Finance Dashboard
          </footer>
        </div>
      </div>

      {/* ADD INCOME / EXPENSE MODAL */}
      {isTransactionOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-6 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#171824] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  Add {transactionType === "expense" ? "Expense" : "Income"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Enter your transaction details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsTransactionOpen(false)}
                aria-label="Close transaction form"
                className="rounded-lg p-2 text-gray-400 hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setTransactionType("expense");
                  setCategory(expenseCategories[0]);
                  setSelectedLabelIds([]);
                }}
                className={`rounded-xl p-3 text-sm font-semibold ${
                  transactionType === "expense"
                    ? "bg-rose-600 text-white"
                    : "bg-white/5 text-gray-400"
                }`}
              >
                Add Expense
              </button>

              <button
                type="button"
                onClick={() => {
                  setTransactionType("income");
                  setCategory(incomeCategories[0]);
                  setSelectedLabelIds([]);
                }}
                className={`rounded-xl p-3 text-sm font-semibold ${
                  transactionType === "income"
                    ? "bg-emerald-600 text-white"
                    : "bg-white/5 text-gray-400"
                }`}
              >
                Add Income
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-gray-400">
                  Description
                </label>

                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    transactionType === "expense"
                      ? "e.g. Dinner with friends"
                      : "e.g. Monthly salary"
                  }
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d14] p-3 outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-400">
                  Amount (₹)
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d14] p-3 outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-400">
                  Category
                </label>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d14] p-3 outline-none focus:border-violet-500"
                >
                  {(transactionType === "expense"
                    ? expenseCategories
                    : incomeCategories
                  ).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-400">Date</label>

                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d14] p-3 text-white outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-3 block text-sm text-gray-400">
                  Labels
                </label>

                <div className="flex flex-wrap gap-2">
                  {labels.map((label) => {
                    const selected = selectedLabelIds.includes(label.id);

                    return (
                      <button
                        key={label.id}
                        type="button"
                        onClick={() => toggleLabel(label.id)}
                        className={`rounded-full border px-3 py-1.5 text-xs ${
                          selected
                            ? "border-violet-500 bg-violet-500/20 text-white"
                            : "border-white/10 text-gray-400"
                        }`}
                      >
                        <span
                          className="mr-2 inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: label.color }}
                        />
                        {label.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full rounded-xl bg-violet-600 py-3 font-semibold transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Saving..." : "Save Transaction"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
