import { AppState, Expense, SavingSession } from '../types/finance';
import { shiftDate, toLocalDateString } from './format';

const STORAGE_KEY = 'tally_expense_tracker_v1';

export function createSeedState(): AppState {
  const today = toLocalDateString();
  const now = Date.now();

  const expenses: Expense[] = [
    {
      id: 'exp-1',
      title: 'Pour-over coffee & croissant',
      amount: 8.5,
      category: 'food',
      method: 'Card',
      date: today,
      time: '08:35',
      createdAt: now - 3600 * 1000 * 5,
    },
    {
      id: 'exp-2',
      title: 'Metro transit pass top-up',
      amount: 14.0,
      category: 'transport',
      method: 'Card',
      date: today,
      time: '09:15',
      createdAt: now - 3600 * 1000 * 4,
    },
    {
      id: 'exp-3',
      title: 'Fresh produce & oat milk',
      amount: 24.8,
      category: 'groceries',
      method: 'Card',
      date: today,
      time: '13:10',
      createdAt: now - 3600 * 1000 * 2,
    },
    {
      id: 'exp-4',
      title: 'Neighborhood ramen bowl',
      amount: 17.5,
      category: 'food',
      method: 'Cash',
      date: shiftDate(today, -1),
      time: '19:20',
      createdAt: now - 86400 * 1000,
    },
    {
      id: 'exp-5',
      title: 'Pharmacy vitamins',
      amount: 21.0,
      category: 'health',
      method: 'Card',
      date: shiftDate(today, -1),
      time: '16:05',
      createdAt: now - 86400 * 1000 - 5000,
    },
    {
      id: 'exp-6',
      title: 'Weekly market basket',
      amount: 58.4,
      category: 'groceries',
      method: 'Card',
      date: shiftDate(today, -2),
      time: '11:40',
      createdAt: now - 86400 * 1000 * 2,
    },
    {
      id: 'exp-7',
      title: 'Indie cinema ticket',
      amount: 16.0,
      category: 'leisure',
      method: 'Card',
      date: shiftDate(today, -2),
      time: '20:00',
      createdAt: now - 86400 * 1000 * 2 - 5000,
    },
    {
      id: 'exp-8',
      title: 'Fiber internet monthly bill',
      amount: 54.0,
      category: 'bills',
      method: 'Transfer',
      date: shiftDate(today, -3),
      time: '10:00',
      createdAt: now - 86400 * 1000 * 3,
    },
    {
      id: 'exp-9',
      title: 'Evening cab ride home',
      amount: 19.25,
      category: 'transport',
      method: 'Card',
      date: shiftDate(today, -4),
      time: '22:15',
      createdAt: now - 86400 * 1000 * 4,
    },
    {
      id: 'exp-10',
      title: 'Desk lamp & notebook',
      amount: 34.9,
      category: 'shopping',
      method: 'Card',
      date: shiftDate(today, -5),
      time: '15:30',
      createdAt: now - 86400 * 1000 * 5,
    },
    {
      id: 'exp-11',
      title: 'Bistro lunch with team',
      amount: 26.5,
      category: 'food',
      method: 'Card',
      date: shiftDate(today, -6),
      time: '12:50',
      createdAt: now - 86400 * 1000 * 6,
    },
    {
      id: 'exp-12',
      title: 'Electricity utility bill',
      amount: 72.0,
      category: 'bills',
      method: 'Transfer',
      date: shiftDate(today, -8),
      time: '09:30',
      createdAt: now - 86400 * 1000 * 8,
    },
    {
      id: 'exp-13',
      title: 'Running socks & water bottle',
      amount: 29.0,
      category: 'health',
      method: 'Card',
      date: shiftDate(today, -10),
      time: '17:45',
      createdAt: now - 86400 * 1000 * 10,
    },
    {
      id: 'exp-14',
      title: 'Supermarket pantry restock',
      amount: 64.2,
      category: 'groceries',
      method: 'Card',
      date: shiftDate(today, -12),
      time: '18:10',
      createdAt: now - 86400 * 1000 * 12,
    },
  ];

  const savingSessions: SavingSession[] = [
    {
      id: 'sav-1',
      name: 'No-Impulse Sprint',
      description: 'Redirect skipped delivery fees and impulse buys into a 14-day sprint.',
      targetAmount: 300,
      startDate: shiftDate(today, -9),
      endDate: shiftDate(today, 5),
      status: 'active',
      kind: 'sprint',
      entries: [
        {
          id: 'se-1',
          amount: 65,
          note: 'Skipped weekend online cart',
          date: shiftDate(today, -8),
          createdAt: now - 86400 * 1000 * 8,
        },
        {
          id: 'se-2',
          amount: 45,
          note: 'Cooked dinner 3 nights in a row',
          date: shiftDate(today, -5),
          createdAt: now - 86400 * 1000 * 5,
        },
        {
          id: 'se-3',
          amount: 50,
          note: 'Mid-sprint budget surplus',
          date: shiftDate(today, -2),
          createdAt: now - 86400 * 1000 * 2,
        },
        {
          id: 'se-4',
          amount: 25,
          note: 'Walked instead of rideshare',
          date: today,
          createdAt: now - 3600 * 1000 * 3,
        },
      ],
    },
    {
      id: 'sav-2',
      name: 'Kyoto Spring Trip',
      description: 'Dedicated travel session for rail pass, stays, and food.',
      targetAmount: 1500,
      startDate: shiftDate(today, -45),
      endDate: shiftDate(today, 75),
      status: 'active',
      kind: 'goal',
      entries: [
        {
          id: 'se-5',
          amount: 400,
          note: 'Monthly paycheck transfer',
          date: shiftDate(today, -32),
          createdAt: now - 86400 * 1000 * 32,
        },
        {
          id: 'se-6',
          amount: 290,
          note: 'Freelance side project payout',
          date: shiftDate(today, -16),
          createdAt: now - 86400 * 1000 * 16,
        },
        {
          id: 'se-7',
          amount: 150,
          note: 'Weekly automated set-aside',
          date: shiftDate(today, -3),
          createdAt: now - 86400 * 1000 * 3,
        },
      ],
    },
    {
      id: 'sav-3',
      name: 'Home Coffee Challenge',
      description: 'Save $6 each weekday by brewing coffee and packing lunch.',
      targetAmount: 180,
      startDate: shiftDate(today, -14),
      endDate: shiftDate(today, 16),
      status: 'active',
      kind: 'challenge',
      entries: [
        {
          id: 'se-8',
          amount: 36,
          note: 'Week 1 weekday brews',
          date: shiftDate(today, -7),
          createdAt: now - 86400 * 1000 * 7,
        },
        {
          id: 'se-9',
          amount: 42,
          note: 'Week 2 packed lunches',
          date: shiftDate(today, -1),
          createdAt: now - 86400 * 1000,
        },
      ],
    },
    {
      id: 'sav-4',
      name: 'Rainy Day Cushion',
      description: 'Completed 30-day starter reserve session.',
      targetAmount: 500,
      startDate: shiftDate(today, -60),
      endDate: shiftDate(today, -30),
      status: 'completed',
      kind: 'goal',
      entries: [
        {
          id: 'se-10',
          amount: 250,
          note: 'Initial reserve deposit',
          date: shiftDate(today, -58),
          createdAt: now - 86400 * 1000 * 58,
        },
        {
          id: 'se-11',
          amount: 250,
          note: 'Final milestone deposit',
          date: shiftDate(today, -31),
          createdAt: now - 86400 * 1000 * 31,
        },
      ],
    },
  ];

  return {
    expenses,
    savingSessions,
    settings: {
      currencySymbol: '$',
      dailyBudget: 65,
      monthlyBudget: 1800,
    },
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed.expenses || !parsed.savingSessions || !parsed.settings) {
      const seed = createSeedState();
      return seed;
    }
    return {
      expenses: parsed.expenses,
      savingSessions: parsed.savingSessions,
      settings: parsed.settings,
    };
  } catch {
    return createSeedState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function exportExpensesToCsv(expenses: Expense[], currencySymbol: string): void {
  const header = ['Date', 'Time', 'Title', 'Category', 'Method', `Amount (${currencySymbol})`];
  const rows = [...expenses]
    .sort((a, b) => (a.date === b.date ? b.time.localeCompare(a.time) : b.date.localeCompare(a.date)))
    .map((e) => [
      e.date,
      e.time,
      `"${e.title.replace(/"/g, '""')}"`,
      e.category,
      e.method,
      e.amount.toFixed(2),
    ]);

  const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `hisab-kitab-expenses-${toLocalDateString()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
