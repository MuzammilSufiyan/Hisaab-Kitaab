package com.hisabkitab.expensetracker;

import android.content.Context;
import android.content.SharedPreferences;
import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class HisabWidgetStorage {

    private static final String PREFS_NAME = "hisab_kitab_widget_prefs";
    private static final String KEY_PENDING = "pending_expenses";
    private static final String KEY_PENDING_TIME = "pending_time_logs";
    private static final String KEY_TODAY_DATE = "today_date";
    private static final String KEY_TODAY_TOTAL = "today_total";
    private static final String KEY_CURRENCY = "currency_symbol";
    private static final String KEY_DAILY_BUDGET = "daily_budget";

    private HisabWidgetStorage() {}

    private static SharedPreferences getPrefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static String getCurrentDate() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    public static String getCurrentTime() {
        return new SimpleDateFormat("HH:mm", Locale.US).format(new Date());
    }

    public static synchronized String getCurrencySymbol(Context context) {
        String sym = getPrefs(context).getString(KEY_CURRENCY, "$");
        return (sym == null || sym.isEmpty()) ? "$" : sym;
    }

    public static synchronized double getTodayTotal(Context context) {
        SharedPreferences prefs = getPrefs(context);
        String savedDate = prefs.getString(KEY_TODAY_DATE, "");
        String currentDate = getCurrentDate();
        if (!currentDate.equals(savedDate)) {
            return 0.0;
        }
        return Double.longBitsToDouble(prefs.getLong(KEY_TODAY_TOTAL, Double.doubleToRawLongBits(0.0)));
    }

    public static synchronized double getDailyBudget(Context context) {
        return Double.longBitsToDouble(
            getPrefs(context).getLong(KEY_DAILY_BUDGET, Double.doubleToRawLongBits(65.0))
        );
    }

    public static synchronized void addPendingExpense(
        Context context,
        String title,
        double amount,
        String category,
        String method
    ) {
        if (amount <= 0) return;
        SharedPreferences prefs = getPrefs(context);
        String today = getCurrentDate();
        String time = getCurrentTime();
        long now = System.currentTimeMillis();

        JSONArray array;
        try {
            array = new JSONArray(prefs.getString(KEY_PENDING, "[]"));
        } catch (JSONException e) {
            array = new JSONArray();
        }

        try {
            JSONObject obj = new JSONObject();
            obj.put("id", "wgt-" + now + "-" + (int) (Math.random() * 9000 + 1000));
            obj.put("title", title);
            obj.put("amount", Math.round(amount * 100.0) / 100.0);
            obj.put("category", category);
            obj.put("method", method);
            obj.put("date", today);
            obj.put("time", time);
            obj.put("createdAt", now);
            array.put(obj);
        } catch (JSONException ignored) {}

        double currentTotal = getTodayTotal(context);
        double nextTotal = Math.round((currentTotal + amount) * 100.0) / 100.0;

        prefs
            .edit()
            .putString(KEY_PENDING, array.toString())
            .putString(KEY_TODAY_DATE, today)
            .putLong(KEY_TODAY_TOTAL, Double.doubleToRawLongBits(nextTotal))
            .apply();
    }

    public static synchronized JSONArray consumePendingExpenses(Context context) {
        SharedPreferences prefs = getPrefs(context);
        String raw = prefs.getString(KEY_PENDING, "[]");
        prefs.edit().putString(KEY_PENDING, "[]").apply();
        try {
            return new JSONArray(raw);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    public static synchronized void addPendingTimeLog(
        Context context,
        String title,
        int minutes,
        String category,
        String note
    ) {
        if (minutes <= 0 || minutes > 1440) return;
        SharedPreferences prefs = getPrefs(context);
        String today = getCurrentDate();
        String startTime = getCurrentTime();
        long now = System.currentTimeMillis();

        JSONArray array;
        try {
            array = new JSONArray(prefs.getString(KEY_PENDING_TIME, "[]"));
        } catch (JSONException e) {
            array = new JSONArray();
        }

        try {
            JSONObject obj = new JSONObject();
            obj.put("id", "wgt-tl-" + now + "-" + (int) (Math.random() * 9000 + 1000));
            obj.put("title", title);
            obj.put("category", category);
            obj.put("minutes", minutes);
            obj.put("date", today);
            obj.put("startTime", startTime);
            obj.put("note", note != null ? note : "");
            obj.put("createdAt", now);
            array.put(obj);
        } catch (JSONException ignored) {}

        prefs
            .edit()
            .putString(KEY_PENDING_TIME, array.toString())
            .apply();
    }

    public static synchronized JSONArray consumePendingTimeLogs(Context context) {
        SharedPreferences prefs = getPrefs(context);
        String raw = prefs.getString(KEY_PENDING_TIME, "[]");
        prefs.edit().putString(KEY_PENDING_TIME, "[]").apply();
        try {
            return new JSONArray(raw);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    public static synchronized void syncFromApp(
        Context context,
        String todayDate,
        double todayTotal,
        String currencySymbol,
        double dailyBudget
    ) {
        SharedPreferences.Editor editor = getPrefs(context).edit();
        if (todayDate != null && !todayDate.isEmpty()) {
            editor.putString(KEY_TODAY_DATE, todayDate);
        }
        editor.putLong(KEY_TODAY_TOTAL, Double.doubleToRawLongBits(Math.max(0.0, todayTotal)));
        if (currencySymbol != null && !currencySymbol.isEmpty()) {
            editor.putString(KEY_CURRENCY, currencySymbol);
        }
        if (dailyBudget > 0) {
            editor.putLong(KEY_DAILY_BUDGET, Double.doubleToRawLongBits(dailyBudget));
        }
        editor.apply();
    }

    public static String formatAmount(double amount, String symbol) {
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.US);
        boolean isWhole = Math.abs(amount - Math.rint(amount)) < 0.005;
        nf.setMinimumFractionDigits(isWhole ? 0 : 2);
        nf.setMaximumFractionDigits(2);
        return symbol + nf.format(amount);
    }

    public static String formatExact(double amount, String symbol) {
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.US);
        nf.setMinimumFractionDigits(2);
        nf.setMaximumFractionDigits(2);
        return symbol + nf.format(amount);
    }

    public static String formatDuration(int totalMinutes) {
        int clamped = Math.max(0, totalMinutes);
        int hours = clamped / 60;
        int mins = clamped % 60;
        if (hours <= 0) {
            return mins + "m";
        }
        if (mins == 0) {
            return hours + "h";
        }
        return hours + "h " + mins + "m";
    }
}
