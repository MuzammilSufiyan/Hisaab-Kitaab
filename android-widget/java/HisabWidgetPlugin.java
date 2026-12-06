package com.hisabkitab.expensetracker;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONException;

@CapacitorPlugin(name = "HisabWidget")
public class HisabWidgetPlugin extends Plugin {

    @PluginMethod
    public void consumePendingExpenses(PluginCall call) {
        JSONArray pending = HisabWidgetStorage.consumePendingExpenses(getContext());
        JSObject result = new JSObject();
        try {
            result.put("expenses", new JSArray(pending.toString()));
        } catch (JSONException e) {
            result.put("expenses", new JSArray());
        }
        call.resolve(result);
    }

    @PluginMethod
    public void syncSummary(PluginCall call) {
        String todayDate = call.getString("todayDate", HisabWidgetStorage.getCurrentDate());
        double todayTotal = call.getDouble("todayTotal", 0.0);
        String currencySymbol = call.getString("currencySymbol", "$");
        double dailyBudget = call.getDouble("dailyBudget", 65.0);

        HisabWidgetStorage.syncFromApp(
            getContext(),
            todayDate,
            todayTotal,
            currencySymbol,
            dailyBudget
        );
        ExpenseWidgetProvider.updateAllWidgets(getContext());
        call.resolve();
    }
}
