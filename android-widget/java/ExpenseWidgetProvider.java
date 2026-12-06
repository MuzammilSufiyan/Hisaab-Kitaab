package com.hisabkitab.expensetracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import android.widget.Toast;

public class ExpenseWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_QUICK_LOG = "com.hisabkitab.expensetracker.ACTION_QUICK_LOG";
    private static final String EXTRA_AMOUNT = "extra_amount";
    private static final String EXTRA_CATEGORY = "extra_category";
    private static final String EXTRA_TITLE = "extra_title";
    private static final String EXTRA_LABEL = "extra_label";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null) return;
        String action = intent.getAction();
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            updateAllWidgets(context);
            return;
        }
        if (ACTION_QUICK_LOG.equals(action)) {
            double amount = intent.getDoubleExtra(EXTRA_AMOUNT, 0.0);
            String category = intent.getStringExtra(EXTRA_CATEGORY);
            String title = intent.getStringExtra(EXTRA_TITLE);
            String label = intent.getStringExtra(EXTRA_LABEL);

            if (amount > 0 && category != null && title != null) {
                HisabWidgetStorage.addPendingExpense(context, title, amount, category, "Card");
                updateAllWidgets(context);
                String currency = HisabWidgetStorage.getCurrencySymbol(context);
                String formatted = HisabWidgetStorage.formatAmount(amount, currency);
                Toast.makeText(
                    context,
                    "Logged " + formatted + " · " + (label != null ? label : category),
                    Toast.LENGTH_SHORT
                ).show();
            }
        }
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName componentName = new ComponentName(context, ExpenseWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(componentName);
        if (ids != null && ids.length > 0) {
            for (int id : ids) {
                updateAppWidget(context, manager, id);
            }
        }
    }

    private static void updateAppWidget(Context context, AppWidgetManager manager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_hisab_kitab);

        String currency = HisabWidgetStorage.getCurrencySymbol(context);
        double todayTotal = HisabWidgetStorage.getTodayTotal(context);
        double dailyBudget = HisabWidgetStorage.getDailyBudget(context);

        views.setTextViewText(R.id.widget_today_amount, HisabWidgetStorage.formatExact(todayTotal, currency));
        views.setTextViewText(
            R.id.widget_today_sub,
            "Today · Limit " + HisabWidgetStorage.formatAmount(dailyBudget, currency)
        );

        // Tap header/total to open full app
        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent launchPi = PendingIntent.getActivity(
            context,
            200,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_header_area, launchPi);

        // Tap "+ Custom" to open lightweight QuickLogActivity without launching full app
        Intent customIntent = new Intent(context, QuickLogActivity.class);
        customIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        PendingIntent customPi = PendingIntent.getActivity(
            context,
            201,
            customIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_btn_custom, customPi);

        // One-tap preset buttons (silent background logging)
        bindPresetButton(
            context,
            views,
            R.id.widget_btn_preset_1,
            101,
            10.0,
            "food",
            "Quick dining",
            "Dining",
            "+" + currency + "10\nDining"
        );
        bindPresetButton(
            context,
            views,
            R.id.widget_btn_preset_2,
            102,
            20.0,
            "transport",
            "Quick transit",
            "Transit",
            "+" + currency + "20\nTransit"
        );
        bindPresetButton(
            context,
            views,
            R.id.widget_btn_preset_3,
            103,
            50.0,
            "groceries",
            "Quick groceries",
            "Groceries",
            "+" + currency + "50\nGroceries"
        );

        manager.updateAppWidget(appWidgetId, views);
    }

    private static void bindPresetButton(
        Context context,
        RemoteViews views,
        int viewId,
        int requestCode,
        double amount,
        String category,
        String title,
        String label,
        String buttonText
    ) {
        views.setTextViewText(viewId, buttonText);
        Intent intent = new Intent(context, ExpenseWidgetProvider.class);
        intent.setAction(ACTION_QUICK_LOG);
        intent.setData(Uri.parse("hisabkitab://quicklog/" + requestCode));
        intent.putExtra(EXTRA_AMOUNT, amount);
        intent.putExtra(EXTRA_CATEGORY, category);
        intent.putExtra(EXTRA_TITLE, title);
        intent.putExtra(EXTRA_LABEL, label);

        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(viewId, pi);
    }
}
