package com.hisabkitab.expensetracker;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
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
    public void consumePendingTimeLogs(PluginCall call) {
        JSONArray pending = HisabWidgetStorage.consumePendingTimeLogs(getContext());
        JSObject result = new JSObject();
        try {
            result.put("timeLogs", new JSArray(pending.toString()));
        } catch (JSONException e) {
            result.put("timeLogs", new JSArray());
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
        JSArray expenseCats = call.getArray("expenseCategories");
        JSArray timeCats = call.getArray("timeCategories");
        HisabWidgetStorage.syncCategoriesFromApp(
            getContext(),
            expenseCats != null ? expenseCats.toString() : null,
            timeCats != null ? timeCats.toString() : null
        );
        ExpenseWidgetProvider.updateAllWidgets(getContext());
        call.resolve();
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String rawName = call.getString("filename", "hisab-kitab-export.txt");
        String content = call.getString("content", "");
        String mimeType = call.getString("mimeType", "text/plain");
        String safeName = (rawName == null ? "hisab-kitab-export.txt" : rawName)
            .replaceAll("[^a-zA-Z0-9._-]", "_");

        try {
            File exportDir = new File(getContext().getCacheDir(), "exports");
            if (!exportDir.exists() && !exportDir.mkdirs()) {
                call.reject("Unable to prepare export folder");
                return;
            }
            File outFile = new File(exportDir, safeName);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write((content == null ? "" : content).getBytes(StandardCharsets.UTF_8));
            }

            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                outFile
            );

            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType(mimeType == null || mimeType.isEmpty() ? "text/plain" : mimeType);
            sendIntent.putExtra(Intent.EXTRA_STREAM, uri);
            sendIntent.putExtra(Intent.EXTRA_SUBJECT, safeName);
            sendIntent.setClipData(ClipData.newRawUri("", uri));
            sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(sendIntent, "Save or share " + safeName);
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (getActivity() != null) {
                getActivity().startActivity(chooser);
            } else {
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(chooser);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to export file", e);
        }
    }
}
