"use client";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Dumbbell,
  Flower2,
  Heart,
  History,
  Leaf,
  LockKeyhole,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type User = { id: number; name: string; email: string };
type Habit = {
  id: number;
  name: string;
  description: string;
  frequency: "Daily" | "Weekly" | "Custom";
  target: number;
  categoryId: number | null;
  category: string | null;
  completed: number | boolean;
  weekCount: number;
};
type Category = { id: number; name: string };
type Log = { completedOn: string; habitName: string; category: string | null };
type DayCount = { completedOn: string; count: number };
type Tab =
  | "Habits"
  | "Goals"
  | "Analytics"
  | "History"
  | "Tips"
  | "Notifications";
type HabitInput = {
  name: string;
  description: string;
  frequency: "Daily" | "Weekly" | "Custom";
  target: number;
  categoryId: number | null;
};

const demoCategories: Category[] = [
  { id: 1, name: "Health" },
  { id: 2, name: "Fitness" },
  { id: 3, name: "Productivity" },
  { id: 4, name: "Personal Development" },
];

const demoHabitTemplates: Habit[] = [
  {
    id: 1,
    name: "Drink a glass of water",
    description: "A refreshing start to the day",
    frequency: "Daily",
    target: 7,
    categoryId: 1,
    category: "Health",
    completed: false,
    weekCount: 6,
  },
  {
    id: 2,
    name: "Take a short walk",
    description: "A little fresh air goes a long way",
    frequency: "Daily",
    target: 5,
    categoryId: 2,
    category: "Fitness",
    completed: false,
    weekCount: 4,
  },
  {
    id: 3,
    name: "Read for 15 minutes",
    description: "A quiet moment with a good book",
    frequency: "Daily",
    target: 5,
    categoryId: 3,
    category: "Productivity",
    completed: false,
    weekCount: 3,
  },
  {
    id: 4,
    name: "Write down one thing you're grateful for",
    description: "End the day with a little gratitude",
    frequency: "Daily",
    target: 4,
    categoryId: 4,
    category: "Personal Development",
    completed: false,
    weekCount: 3,
  },
];

function createDemoLogs(endDate: string, habits: Habit[]): Log[] {
  const completionPattern = [
    [0, 1, 2, 3, 4, 5, 6],
    [0, 1, 3, 5],
    [1, 2, 4],
    [0, 3, 6],
  ];

  return pastDays(endDate, 21).flatMap((date, index) => {
    const daysAgo = 20 - index;
    return habits
      .filter((_, habitIndex) => {
        const pattern =
          completionPattern[habitIndex % completionPattern.length];
        return pattern.includes(daysAgo % 7);
      })
      .map((habit) => ({
        completedOn: date,
        habitName: habit.name,
        category: habit.category,
      }));
  });
}

function createGuestDashboard(
  date: string,
  habits: Habit[],
  logs: Log[],
): { habits: Habit[]; days: DayCount[] } {
  const week = pastDays(date, 7);
  return {
    habits: habits.map((habit) => ({
      ...habit,
      completed: logs.some(
        (log) => log.completedOn === date && log.habitName === habit.name,
      ),
      weekCount: logs.filter(
        (log) =>
          log.completedOn >= week[0] &&
          log.completedOn <= date &&
          log.habitName === habit.name,
      ).length,
    })),
    days: week.map((completedOn) => ({
      completedOn,
      count: logs.filter((log) => log.completedOn === completedOn).length,
    })),
  };
}

const navigation: { name: Tab; icon: typeof Heart }[] = [
  { name: "Habits", icon: Heart },
  { name: "Goals", icon: Target },
  { name: "Analytics", icon: TrendingUp },
  { name: "History", icon: History },
  { name: "Tips", icon: BookOpen },
  { name: "Notifications", icon: Bell },
];

const tips = [
  {
    title: "Start smaller than you think",
    body: "Make the first version of a habit easy enough to do on your busiest day.",
    icon: Leaf,
  },
  {
    title: "Give your habit a home",
    body: "Pair a new routine with a time or place you already visit every day.",
    icon: Clock3,
  },
  {
    title: "Notice your progress",
    body: "A quick check-in keeps small wins visible and your routine on track.",
    icon: Sparkles,
  },
];

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error(
      "Can't reach the app server. In the project folder, run npm.cmd run dev and try again.",
    );
  }
  const data: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : "The request could not be completed.";
    throw new Error(message);
  }
  return data as T;
}

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(value: string): Date {
  return new Date(`${value}T12:00:00`);
}

function formatDay(
  value: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(
    "en",
    options ?? { weekday: "long", month: "long", day: "numeric" },
  ).format(dateFromKey(value));
}

function pastDays(end: string, amount: number): string[] {
  return Array.from({ length: amount }, (_, index) => {
    const date = dateFromKey(end);
    date.setDate(date.getDate() - (amount - index - 1));
    return dateKey(date);
  });
}

function categoryIcon(category: string | null) {
  if (category === "Fitness") return Dumbbell;
  if (category === "Health") return Heart;
  if (category === "Productivity") return BookOpen;
  if (category === "Personal Development") return Sparkles;
  return Flower2;
}

function Initials({ name }: { name: string }) {
  return (
    <span className="avatar" aria-hidden="true">
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")}
    </span>
  );
}

function AuthDialog({
  mode,
  busy,
  error,
  onClose,
  onModeChange,
  onSubmit,
}: {
  mode: "login" | "register";
  busy: boolean;
  error: string;
  onClose: () => void;
  onModeChange: (mode: "login" | "register") => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <button
          className="icon-button dialog-close"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={19} />
        </button>
        <span className="eyebrow">A little better, every day</span>
        <h2 id="auth-title">
          {mode === "register" ? "Create your account" : "Welcome back"}
        </h2>
        <p className="muted-copy">
          {mode === "register"
            ? "Start making room for the routines that matter."
            : "Pick up where you left off."}
        </p>
        <form className="form-stack" onSubmit={onSubmit}>
          {mode === "register" && (
            <label>
              Your name
              <input
                name="name"
                autoComplete="name"
                minLength={2}
                maxLength={80}
                required
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              minLength={mode === "register" ? 8 : undefined}
              maxLength={72}
              required
            />
            {mode === "register" && <small>Use at least 8 characters.</small>}
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary-button full-button" disabled={busy}>
            {busy
              ? "One moment…"
              : mode === "register"
                ? "Create account"
                : "Sign in"}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>
        <p className="auth-switch">
          {mode === "register"
            ? "Already have an account?"
            : "New to Day by Day?"}{" "}
          <button
            type="button"
            onClick={() =>
              onModeChange(mode === "register" ? "login" : "register")
            }
          >
            {mode === "register" ? "Sign in" : "Create an account"}
          </button>
        </p>
        <p className="privacy-note">
          <LockKeyhole size={13} /> Your account details stay private.
        </p>
      </section>
    </div>
  );
}

function LandingPage({
  onAuth,
  onExplore,
}: {
  onAuth: (mode: "login" | "register") => void;
  onExplore: () => void;
}) {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <a className="brand" href="#" aria-label="Day by Day home">
          <span className="brand-mark">
            <Check size={18} strokeWidth={3} />
          </span>
          <span>day by day</span>
        </a>
        <nav className="landing-links" aria-label="Main navigation">
          <a href="#benefits">Benefits</a>
          <a href="#about">About</a>
          <button className="text-button" onClick={onExplore}>
            Explore app
          </button>
          <button className="text-button" onClick={() => onAuth("login")}>
            Sign in
          </button>
        </nav>
      </header>
      <section className="hero" id="about">
        <div className="hero-copy">
          <span className="hero-kicker">
            <Sparkles size={14} /> A softer way to stay consistent
          </span>
          <h1>
            Small steps.
            <br />
            <span>Stronger habits.</span>
          </h1>
          <p>
            Make space for the routines you want to keep. Track each day,
            celebrate the little wins, and grow at your own pace.
          </p>
          <button className="hero-button" onClick={() => onAuth("register")}>
            Start your journey <ArrowRight size={17} />
          </button>
          <button className="preview-button" onClick={onExplore}>
            Explore without an account
          </button>
          <div className="hero-note">
            <CheckCircle2 size={16} /> Your progress, one day at a time
          </div>
        </div>
        <div
          className="hero-art"
          aria-label="Illustration of a habit checklist"
        >
          <div className="art-glow" />
          <div className="art-sparkle sparkle-one">✦</div>
          <div className="art-sparkle sparkle-two">✧</div>
          <div className="calendar-illustration">
            <div className="calendar-rings">
              <i />
              <i />
            </div>
            <div className="calendar-top">
              <span className="calendar-face">☺</span>
              <span>ONE DAY AT A TIME</span>
              <span>✦</span>
            </div>
            <div className="calendar-date">TODAY</div>
            <div className="calendar-checks">
              <span>
                <i>✓</i>
                <b />
                <b />
              </span>
              <span>
                <i>✓</i>
                <b />
                <b />
              </span>
              <span>
                <i className="check-empty" />
                <b />
                <b />
              </span>
            </div>
            <div className="calendar-sticker">
              <Check size={34} strokeWidth={3} />
            </div>
          </div>
          <div className="floating-note note-left">
            <span>🌱</span>
            <div>
              <b>A fresh start</b>
              <small>Every single day</small>
            </div>
          </div>
          <div className="floating-note note-right">
            <span className="note-check">
              <Check size={15} />
            </span>
            <div>
              <b>One small win</b>
              <small>You&apos;re doing great!</small>
            </div>
          </div>
        </div>
      </section>
      <section className="benefits" id="benefits">
        <div className="section-heading">
          <span className="eyebrow">Make it yours</span>
          <h2>A little rhythm goes a long way.</h2>
        </div>
        <div className="benefit-grid">
          <article className="benefit-card">
            <span className="benefit-icon lavender">
              <Target size={20} />
            </span>
            <h3>Choose your goals</h3>
            <p>
              Create routines that fit your life, with a cadence and target that
              feel right.
            </p>
          </article>
          <article className="benefit-card">
            <span className="benefit-icon peach">
              <CalendarDays size={20} />
            </span>
            <h3>Check in each day</h3>
            <p>
              Keep a simple daily log and see your consistency grow over time.
            </p>
          </article>
          <article className="benefit-card">
            <span className="benefit-icon mint">
              <TrendingUp size={20} />
            </span>
            <h3>Notice your progress</h3>
            <p>
              Review your activity, celebrate the wins, and adjust as you go.
            </p>
          </article>
        </div>
      </section>
      <footer className="landing-footer">
        <a className="brand" href="#">
          <span className="brand-mark">
            <Check size={16} strokeWidth={3} />
          </span>
          <span>day by day</span>
        </a>
        <span>Progress over perfection.</span>
      </footer>
    </main>
  );
}

function HabitDialog({
  habit,
  categories,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  habit: Habit | null;
  categories: Category[];
  busy: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="auth-dialog habit-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-dialog-title"
      >
        <button
          className="icon-button dialog-close"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={19} />
        </button>
        <span className="eyebrow">
          {habit ? "A small adjustment" : "Make a little room for you"}
        </span>
        <h2 id="habit-dialog-title">
          {habit ? "Edit your habit" : "Add a new habit"}
        </h2>
        <form className="form-stack" onSubmit={onSubmit}>
          <label>
            Habit name
            <input
              name="name"
              defaultValue={habit?.name}
              maxLength={100}
              placeholder="e.g. Take a short walk"
              required
            />
          </label>
          <label>
            Description <span className="optional-label">Optional</span>
            <textarea
              name="description"
              rows={3}
              defaultValue={habit?.description ?? ""}
              maxLength={500}
              placeholder="A little detail to help you remember…"
            />
          </label>
          <div className="form-row">
            <label>
              Category
              <select name="categoryId" defaultValue={habit?.categoryId ?? ""}>
                <option value="">No category</option>
                {categories.map((category) => (
                  <option value={category.id} key={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Frequency
              <select
                name="frequency"
                defaultValue={habit?.frequency ?? "Daily"}
              >
                <option>Daily</option>
                <option>Weekly</option>
                <option>Custom</option>
              </select>
            </label>
          </div>
          <label>
            Target completions per week
            <input
              name="target"
              type="number"
              min={1}
              max={30}
              defaultValue={habit?.target ?? 7}
              required
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary-button full-button" disabled={busy}>
            {busy ? "Saving…" : habit ? "Save changes" : "Add habit"}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>
      </section>
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-state">
      <span className="empty-art">
        <Flower2 size={29} />
      </span>
      <h3>A fresh start begins here.</h3>
      <p>
        Add your first habit and make a little room for a routine you care
        about.
      </p>
      <button className="primary-button" onClick={onAdd}>
        <Plus size={17} /> Add your first habit
      </button>
    </div>
  );
}

function ProgressChart({
  dates,
  days,
  total,
}: {
  dates: string[];
  days: DayCount[];
  total: number;
}) {
  const values = new Map(
    days.map((day) => [day.completedOn, Number(day.count)]),
  );
  const max = Math.max(1, ...Array.from(values.values()));

  return (
    <div
      className="chart"
      role="img"
      aria-label="Habit completions over the last seven days"
    >
      {dates.map((date) => {
        const count = values.get(date) ?? 0;
        const height = count === 0 ? 6 : Math.max(14, (count / max) * 100);
        return (
          <div
            className="chart-column"
            key={date}
            title={`${formatDay(date, { weekday: "long" })}: ${count} completed`}
          >
            <span className="chart-value">{count > 0 ? count : ""}</span>
            <div className="chart-track">
              <div className="chart-bar" style={{ height: `${height}%` }} />
            </div>
            <span className="chart-label">
              {formatDay(date, { weekday: "short" }).slice(0, 2)}
            </span>
          </div>
        );
      })}
      <span className="chart-caption">
        {total === 1 ? "habit" : "habits"} tracked this week
      </span>
    </div>
  );
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [booting, setBooting] = useState(true);
  const [modalMode, setModalMode] = useState<"login" | "register" | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [habitDialog, setHabitDialog] = useState<Habit | null | undefined>(
    undefined,
  );
  const [habitBusy, setHabitBusy] = useState(false);
  const [habitError, setHabitError] = useState("");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [days, setDays] = useState<DayCount[]>([]);
  const [selectedDate, setSelectedDate] = useState("2000-01-01");
  const [todayKey, setTodayKey] = useState("2000-01-01");
  const [activeTab, setActiveTab] = useState<Tab>("Habits");
  const [query, setQuery] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const loadDashboard = useCallback(async (date: string) => {
    const from = pastDays(date, 7)[0];
    const [habitData, categoryData, logData] = await Promise.all([
      api<{ habits: Habit[] }>(`/api/habits?date=${date}`),
      api<{ categories: Category[] }>("/api/categories"),
      api<{ logs: Log[]; days: DayCount[] }>(
        `/api/logs?from=${from}&to=${date}`,
      ),
    ]);
    setHabits(habitData.habits);
    setCategories(categoryData.categories);
    setLogs(logData.logs);
    setDays(logData.days);
  }, []);

  useEffect(() => {
    api<{ user: User | null }>("/api/auth/me")
      .then(async ({ user: currentUser }) => {
        const currentDate = dateKey(new Date());
        setTodayKey(currentDate);
        setSelectedDate(currentDate);
        if (currentUser) {
          setUser(currentUser);
          await loadDashboard(currentDate);
        }
      })
      .catch((error: unknown) =>
        setNotice(
          error instanceof Error
            ? error.message
            : "Could not load your account.",
        ),
      )
      .finally(() => setBooting(false));
  }, [loadDashboard]);

  const week = useMemo(() => pastDays(selectedDate, 7), [selectedDate]);
  const completedCount = habits.filter((habit) =>
    Boolean(habit.completed),
  ).length;
  const remainingCount = Math.max(0, habits.length - completedCount);
  const progress = habits.length
    ? Math.round((completedCount / habits.length) * 100)
    : 0;
  const weekTotal = days.reduce((sum, day) => sum + Number(day.count), 0);
  const filteredHabits = habits.filter((habit) => {
    const search = query.trim().toLowerCase();
    return (
      !search ||
      habit.name.toLowerCase().includes(search) ||
      (habit.category ?? "").toLowerCase().includes(search)
    );
  });

  function exploreDemo() {
    const currentDate = dateKey(new Date());
    const sampleHabits = demoHabitTemplates.map((habit) => ({ ...habit }));
    const sampleLogs = createDemoLogs(currentDate, sampleHabits);
    const dashboard = createGuestDashboard(
      currentDate,
      sampleHabits,
      sampleLogs,
    );

    setTodayKey(currentDate);
    setSelectedDate(currentDate);
    setIsGuest(true);
    setUser({ id: 0, name: "Guest", email: "" });
    setCategories(demoCategories);
    setHabits(dashboard.habits);
    setLogs(sampleLogs);
    setDays(dashboard.days);
    setActiveTab("Habits");
    setNotice("");
  }

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError("");
    const form = new FormData(event.currentTarget);
    const mode = modalMode ?? "login";
    try {
      const { user: account } = await api<{ user: User }>(
        `/api/auth/${mode === "register" ? "register" : "login"}`,
        {
          method: "POST",
          body: JSON.stringify({
            name: form.get("name"),
            email: form.get("email"),
            password: form.get("password"),
          }),
        },
      );
      setIsGuest(false);
      setUser(account);
      setModalMode(null);
      await loadDashboard(selectedDate);
      setNotice("");
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Could not sign in.",
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function submitHabit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHabitBusy(true);
    setHabitError("");
    const form = new FormData(event.currentTarget);
    const input: HabitInput = {
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      frequency: String(
        form.get("frequency") ?? "Daily",
      ) as HabitInput["frequency"],
      target: Number(form.get("target")),
      categoryId: form.get("categoryId")
        ? Number(form.get("categoryId"))
        : null,
    };
    try {
      if (isGuest) {
        const existingHabit = habits.find(
          (habit) => habit.id === habitDialog?.id,
        );
        const category =
          categories.find((item) => item.id === input.categoryId)?.name ?? null;
        const savedHabit: Habit = {
          ...input,
          id:
            habitDialog?.id ??
            Math.max(0, ...habits.map((habit) => habit.id)) + 1,
          category,
          completed: existingHabit?.completed ?? false,
          weekCount: existingHabit?.weekCount ?? 0,
        };
        const nextHabits = existingHabit
          ? habits.map((habit) =>
              habit.id === existingHabit.id ? savedHabit : habit,
            )
          : [...habits, savedHabit];
        const nextLogs = existingHabit
          ? logs.map((log) =>
              log.habitName === existingHabit.name
                ? {
                    ...log,
                    habitName: savedHabit.name,
                    category: savedHabit.category,
                  }
                : log,
            )
          : logs;
        const dashboard = createGuestDashboard(
          selectedDate,
          nextHabits,
          nextLogs,
        );
        setHabits(dashboard.habits);
        setLogs(nextLogs);
        setDays(dashboard.days);
        setHabitDialog(undefined);
        setNotice(
          existingHabit
            ? "Your habit has been updated."
            : "Your new habit is ready.",
        );
        return;
      }

      await api(
        habitDialog?.id ? `/api/habits/${habitDialog.id}` : "/api/habits",
        {
          method: habitDialog?.id ? "PATCH" : "POST",
          body: JSON.stringify(input),
        },
      );
      setHabitDialog(undefined);
      await loadDashboard(selectedDate);
      setNotice(
        habitDialog
          ? "Your habit has been updated."
          : "Your new habit is ready.",
      );
    } catch (error) {
      setHabitError(
        error instanceof Error ? error.message : "Could not save your habit.",
      );
    } finally {
      setHabitBusy(false);
    }
  }

  async function toggleHabit(habit: Habit) {
    try {
      if (isGuest) {
        const isCompleted = Boolean(habit.completed);
        const nextLogs = isCompleted
          ? logs.filter(
              (log) =>
                log.completedOn !== selectedDate ||
                log.habitName !== habit.name,
            )
          : [
              {
                completedOn: selectedDate,
                habitName: habit.name,
                category: habit.category,
              },
              ...logs,
            ];
        const dashboard = createGuestDashboard(selectedDate, habits, nextLogs);
        setHabits(dashboard.habits);
        setLogs(nextLogs);
        setDays(dashboard.days);
        setNotice(
          isCompleted
            ? "Completion removed from your log."
            : "A little win, logged!",
        );
        return;
      }

      await api(`/api/habits/${habit.id}`, {
        method: "POST",
        body: JSON.stringify({
          completedOn: selectedDate,
          completed: !Boolean(habit.completed),
        }),
      });
      await loadDashboard(selectedDate);
      setNotice(
        Boolean(habit.completed)
          ? "Completion removed from your log."
          : "A little win, logged!",
      );
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not update your log.",
      );
    }
  }

  async function deleteHabit(habit: Habit) {
    if (!window.confirm(`Delete "${habit.name}" and its completion history?`))
      return;
    try {
      if (isGuest) {
        const nextHabits = habits.filter((item) => item.id !== habit.id);
        const nextLogs = logs.filter((log) => log.habitName !== habit.name);
        const dashboard = createGuestDashboard(
          selectedDate,
          nextHabits,
          nextLogs,
        );
        setHabits(dashboard.habits);
        setLogs(nextLogs);
        setDays(dashboard.days);
        setNotice("Habit and its logs deleted.");
        return;
      }

      await api(`/api/habits/${habit.id}`, { method: "DELETE" });
      await loadDashboard(selectedDate);
      setNotice("Habit and its logs deleted.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not delete the habit.",
      );
    }
  }

  async function signOut() {
    try {
      if (isGuest) {
        setIsGuest(false);
        setUser(null);
        setHabits([]);
        setCategories([]);
        setLogs([]);
        setDays([]);
        setNotice("");
        setActiveTab("Habits");
        return;
      }

      await api("/api/auth/logout", { method: "POST" });
      setUser(null);
      setHabits([]);
      setNotice("");
      setActiveTab("Habits");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  async function changeDate(date: string) {
    if (date > dateKey(new Date())) return;
    setSelectedDate(date);
    if (isGuest) {
      const dashboard = createGuestDashboard(date, habits, logs);
      setHabits(dashboard.habits);
      setDays(dashboard.days);
      return;
    }

    try {
      await loadDashboard(date);
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not load this date.",
      );
    }
  }

  if (booting) {
    return (
      <main className="loading-screen">
        <span className="loading-mark">
          <Check size={22} />
        </span>
        <p>Making a little space for your day…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <>
        <LandingPage
          onAuth={(mode) => {
            setAuthError("");
            setModalMode(mode);
          }}
          onExplore={exploreDemo}
        />
        {notice && (
          <div className="toast toast-error" role="status">
            {notice}
            <button onClick={() => setNotice("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
        {modalMode && (
          <AuthDialog
            mode={modalMode}
            busy={authBusy}
            error={authError}
            onClose={() => setModalMode(null)}
            onModeChange={(mode) => {
              setAuthError("");
              setModalMode(mode);
            }}
            onSubmit={submitAuth}
          />
        )}
      </>
    );
  }

  const dateIsToday = selectedDate === todayKey;
  const pageTitle: Record<Tab, string> = {
    Habits: dateIsToday
      ? "Your day, your pace."
      : formatDay(selectedDate, { weekday: "long" }),
    Goals: "Little steps add up.",
    Analytics: "Look how far you've come.",
    History: "A record of your small wins.",
    Tips: "A little inspiration.",
    Notifications: "A moment to check in.",
  };

  return (
    <main className="dashboard-shell">
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <a
          className="brand sidebar-brand"
          href="#"
          aria-label="Day by Day home"
        >
          <span className="brand-mark">
            <Check size={17} strokeWidth={3} />
          </span>
          <span>day by day</span>
        </a>
        <div className="sidebar-caption">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Dashboard navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${activeTab === name ? "nav-active" : ""}`}
              onClick={() => {
                setActiveTab(name);
                setMobileNavOpen(false);
              }}
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{name}</span>
              {name === "Notifications" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="gentle-reminder">
            <span>
              <Flower2 size={17} />
            </span>
            <p>
              Consistency is built
              <br />
              one day at a time.
            </p>
            <span className="reminder-sparkle">✦</span>
          </div>
          <div className="profile-row">
            <Initials name={user.name} />
            <span className="profile-name">{user.name}</span>
            <button
              className="icon-button profile-menu"
              onClick={signOut}
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      {mobileNavOpen && (
        <button
          className="nav-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>
          <label className="search-field">
            <Search size={16} />
            <input
              placeholder="Find a habit or category…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search habits"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </label>
          <div className="topbar-actions">
            {isGuest ? (
              <span className="preview-badge">PREVIEW MODE</span>
            ) : (
              <span className="topbar-date">
                {formatDay(todayKey, { month: "short", day: "numeric" })}
              </span>
            )}
            <button
              className="icon-button topbar-bell"
              onClick={() => setActiveTab("Notifications")}
              aria-label="Notifications"
            >
              <Bell size={18} />
            </button>
            <button className="topbar-user" onClick={signOut}>
              <Initials name={user.name} />
              <span>{user.name.split(" ")[0]}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        <div className="page-content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                {formatDay(selectedDate, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </span>
              <h1>{pageTitle[activeTab]}</h1>
              <p>
                {activeTab === "Habits"
                  ? "Show up for what matters, one check-in at a time."
                  : "Your journey is made up of little moments like these."}
              </p>
            </div>
            {activeTab === "Habits" && (
              <button
                className="primary-button add-button"
                onClick={() => {
                  setHabitError("");
                  setHabitDialog(null);
                }}
              >
                <Plus size={17} /> New habit
              </button>
            )}
          </div>
          {notice && (
            <div className="toast-inline" role="status">
              {notice}
              <button onClick={() => setNotice("")} aria-label="Dismiss">
                <X size={15} />
              </button>
            </div>
          )}
          <section className="stat-grid" aria-label="Habit summary">
            <article className="stat-card stat-progress">
              <div className="stat-top">
                <span>Today&apos;s progress</span>
                <span className="stat-icon">
                  <TrendingUp size={17} />
                </span>
              </div>
              <div className="stat-value">
                {progress}
                <small>%</small>
              </div>
              <div className="stat-foot">
                <div className="mini-track">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <span>
                  {completedCount} of {habits.length} done
                </span>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span>Active habits</span>
                <span className="stat-icon icon-lilac">
                  <Heart size={16} />
                </span>
              </div>
              <div className="stat-value">{habits.length}</div>
              <div className="stat-foot">
                <span>Little routines you care about</span>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span>Completed today</span>
                <span className="stat-icon icon-peach">
                  <CheckCircle2 size={16} />
                </span>
              </div>
              <div className="stat-value">
                {completedCount}
                <small>/{habits.length}</small>
              </div>
              <div className="stat-foot">
                <span>
                  {completedCount
                    ? "Look at you showing up!"
                    : "Your first win is waiting"}
                </span>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span>Still to go</span>
                <span className="stat-icon icon-mint">
                  <Target size={16} />
                </span>
              </div>
              <div className="stat-value">{remainingCount}</div>
              <div className="stat-foot">
                <span>
                  {remainingCount
                    ? "One step at a time"
                    : "You're all caught up"}
                </span>
              </div>
            </article>
          </section>
          <div className="dashboard-grid">
            <div className="main-column">
              {activeTab === "Habits" && (
                <section className="panel habits-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>{dateIsToday ? "Today's habits" : "Your habits"}</h2>
                      <p>
                        {habits.length
                          ? "Every check-in is a promise kept to yourself."
                          : "Your first small step can start right here."}
                      </p>
                    </div>
                    <button
                      className="subtle-button"
                      onClick={() => setActiveTab("History")}
                    >
                      View history <ArrowRight size={15} />
                    </button>
                  </div>
                  {filteredHabits.length ? (
                    <div className="habit-list">
                      {filteredHabits.map((habit) => {
                        const Icon = categoryIcon(habit.category);
                        return (
                          <article
                            className={`habit-row ${habit.completed ? "habit-done" : ""}`}
                            key={habit.id}
                          >
                            <button
                              className={`completion-button ${habit.completed ? "completion-checked" : ""}`}
                              onClick={() => void toggleHabit(habit)}
                              aria-label={`${habit.completed ? "Mark incomplete" : "Mark complete"}: ${habit.name}`}
                              aria-pressed={Boolean(habit.completed)}
                            >
                              {Boolean(habit.completed) && (
                                <Check size={16} strokeWidth={2.7} />
                              )}
                            </button>
                            <span className="habit-icon">
                              <Icon size={18} />
                            </span>
                            <div className="habit-info">
                              <h3>{habit.name}</h3>
                              <p>
                                {habit.description ||
                                  habit.category ||
                                  "A little progress, at your own pace"}
                              </p>
                            </div>
                            <div className="habit-meta">
                              <span className="category-pill">
                                {habit.category ?? habit.frequency}
                              </span>
                              <span className="habit-frequency">
                                {habit.weekCount}/{habit.target} this week
                              </span>
                            </div>
                            <div className="habit-actions">
                              <button
                                className="icon-button"
                                onClick={() => {
                                  setHabitError("");
                                  setHabitDialog(habit);
                                }}
                                aria-label={`Edit ${habit.name}`}
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                className="icon-button delete-action"
                                onClick={() => void deleteHabit(habit)}
                                aria-label={`Delete ${habit.name}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : habits.length ? (
                    <div className="empty-search">
                      <Search size={19} />
                      <p>No habits match “{query}”. Try a different search.</p>
                    </div>
                  ) : (
                    <EmptyState
                      onAdd={() => {
                        setHabitError("");
                        setHabitDialog(null);
                      }}
                    />
                  )}
                  {habits.length > 0 && (
                    <div className="habit-list-footer">
                      <span>
                        <CheckCircle2 size={15} /> Small steps count.
                      </span>
                      <button
                        onClick={() => {
                          setHabitError("");
                          setHabitDialog(null);
                        }}
                      >
                        <Plus size={15} /> Add another
                      </button>
                    </div>
                  )}
                </section>
              )}
              {activeTab === "Goals" && (
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Your weekly goals</h2>
                      <p>Gentle targets, shaped around your routine.</p>
                    </div>
                  </div>
                  {habits.length ? (
                    <div className="goal-list">
                      {habits.map((habit) => (
                        <article className="goal-row" key={habit.id}>
                          <div className="goal-copy">
                            <span className="goal-symbol">
                              <Target size={17} />
                            </span>
                            <div>
                              <h3>{habit.name}</h3>
                              <p>
                                {habit.frequency} · {habit.target}{" "}
                                {habit.target === 1 ? "time" : "times"} this
                                week
                              </p>
                            </div>
                          </div>
                          <div className="goal-progress">
                            <div className="mini-track">
                              <span
                                style={{
                                  width: `${Math.min(100, Math.round((habit.weekCount / habit.target) * 100))}%`,
                                }}
                              />
                            </div>
                            <b>
                              {habit.weekCount}/{habit.target}
                            </b>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      onAdd={() => {
                        setHabitError("");
                        setHabitDialog(null);
                      }}
                    />
                  )}
                </section>
              )}
              {activeTab === "Analytics" && (
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Your activity</h2>
                      <p>A week of small steps, all in one place.</p>
                    </div>
                    <span className="trend-badge">
                      <ArrowUpRight size={15} /> {weekTotal} check-ins
                    </span>
                  </div>
                  <ProgressChart
                    dates={week}
                    days={days}
                    total={habits.length}
                  />
                  <div className="analytics-summary">
                    <div>
                      <span>This week</span>
                      <b>
                        {weekTotal} <small>check-ins</small>
                      </b>
                    </div>
                    <div>
                      <span>Daily average</span>
                      <b>
                        {(weekTotal / 7).toFixed(1)} <small>check-ins</small>
                      </b>
                    </div>
                    <div>
                      <span>Habits in motion</span>
                      <b>{habits.length}</b>
                    </div>
                  </div>
                </section>
              )}
              {activeTab === "History" && (
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Recent activity</h2>
                      <p>Your check-ins from the last seven days.</p>
                    </div>
                    <span className="trend-badge">
                      <History size={15} /> {weekTotal} check-ins
                    </span>
                  </div>
                  {logs.length ? (
                    <div className="history-list">
                      {logs.map((log, index) => (
                        <article
                          className="history-row"
                          key={`${log.completedOn}-${log.habitName}-${index}`}
                        >
                          <span className="history-check">
                            <Check size={15} />
                          </span>
                          <div>
                            <h3>{log.habitName}</h3>
                            <p>{log.category ?? "Personal habit"}</p>
                          </div>
                          <time>
                            {formatDay(log.completedOn, {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                            })}
                          </time>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="quiet-state">
                      <span className="quiet-icon">
                        <History size={20} />
                      </span>
                      <h3>Your next win will show up here.</h3>
                      <p>Complete a habit to start building your history.</p>
                    </div>
                  )}
                </section>
              )}
              {activeTab === "Tips" && (
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Kind reminders for your routine</h2>
                      <p>
                        There is no perfect pace. Find the one that works for
                        you.
                      </p>
                    </div>
                  </div>
                  <div className="tips-list">
                    {tips.map(({ title, body, icon: Icon }) => (
                      <article className="tip-card" key={title}>
                        <span className="tip-icon">
                          <Icon size={19} />
                        </span>
                        <div>
                          <h3>{title}</h3>
                          <p>{body}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="kind-note">
                    <Sparkles size={17} />
                    <span>
                      Missed a day? That&apos;s okay. Today is another chance to
                      begin.
                    </span>
                  </div>
                </section>
              )}
              {activeTab === "Notifications" && (
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Your check-ins</h2>
                      <p>A quiet space for updates about your habits.</p>
                    </div>
                  </div>
                  <div className="quiet-state">
                    <span className="quiet-icon">
                      <Bell size={20} />
                    </span>
                    <h3>You&apos;re all caught up.</h3>
                    <p>
                      We&apos;ll keep this space ready for your progress
                      updates.
                    </p>
                  </div>
                </section>
              )}
            </div>
            <aside className="side-column">
              <section className="panel calendar-panel">
                <div className="panel-heading calendar-title">
                  <div>
                    <h2>Your week</h2>
                    <p>
                      {formatDay(week[0], { month: "short", day: "numeric" })} –{" "}
                      {formatDay(week[6], { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <div className="calendar-arrows">
                    <button
                      className="icon-button"
                      onClick={() =>
                        void changeDate(
                          dateKey(
                            new Date(
                              dateFromKey(selectedDate).setDate(
                                dateFromKey(selectedDate).getDate() - 7,
                              ),
                            ),
                          ),
                        )
                      }
                      aria-label="Previous week"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => void changeDate(todayKey)}
                      aria-label="Go to today"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
                <div className="week-strip">
                  {week.map((date) => {
                    const isFuture = date > todayKey;
                    const hasActivity =
                      (days.find((day) => day.completedOn === date)?.count ??
                        0) > 0;
                    return (
                      <button
                        key={date}
                        className={`week-day ${selectedDate === date ? "week-day-selected" : ""} ${date === todayKey ? "week-day-today" : ""}`}
                        onClick={() => void changeDate(date)}
                        disabled={isFuture}
                        aria-pressed={selectedDate === date}
                      >
                        <span>
                          {formatDay(date, { weekday: "short" }).slice(0, 1)}
                        </span>
                        <b>{dateFromKey(date).getDate()}</b>
                        <i className={hasActivity ? "day-has-activity" : ""} />
                      </button>
                    );
                  })}
                </div>
                <div className="calendar-foot">
                  <span>
                    <span className="legend-dot" /> Check in when you&apos;re
                    ready
                  </span>
                  <CalendarDays size={15} />
                </div>
              </section>
              <section className="week-card">
                <div className="week-card-top">
                  <span className="week-card-icon">
                    <Sparkles size={17} />
                  </span>
                  <span>YOUR WEEK, SO FAR</span>
                </div>
                <div className="week-card-count">
                  {weekTotal}
                  <small> {weekTotal === 1 ? "check-in" : "check-ins"}</small>
                </div>
                <p>
                  {weekTotal
                    ? "Every one of these moments is worth celebrating."
                    : "Your next small win is just around the corner."}
                </p>
                <div className="week-card-bottom">
                  <span>Little by little</span>
                  {weekTotal > 0 ? (
                    <ArrowUpRight size={16} />
                  ) : (
                    <ArrowDownRight size={16} />
                  )}
                </div>
              </section>
              <section className="panel gentle-panel">
                <span className="gentle-icon">
                  <CircleHelp size={17} />
                </span>
                <div>
                  <h3>Need a little help?</h3>
                  <p>
                    Start with one small routine. You can always adjust it
                    later.
                  </p>
                  <button onClick={() => setActiveTab("Tips")}>
                    Browse gentle tips <ArrowRight size={13} />
                  </button>
                </div>
              </section>
              <div className="dashboard-footer">
                Progress over perfection <span>✦</span>
              </div>
            </aside>
          </div>
        </div>
      </section>
      {habitDialog !== undefined && (
        <HabitDialog
          habit={habitDialog}
          categories={categories}
          busy={habitBusy}
          error={habitError}
          onClose={() => setHabitDialog(undefined)}
          onSubmit={submitHabit}
        />
      )}
    </main>
  );
}
