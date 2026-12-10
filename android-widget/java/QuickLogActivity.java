package com.hisabkitab.expensetracker;

import android.graphics.Color;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

public class QuickLogActivity extends AppCompatActivity {

    public static final String EXTRA_MODE = "extra_mode";

    private static final String[] EXPENSE_CATEGORY_IDS = {
        "food",
        "groceries",
        "transport",
        "bills",
        "shopping",
        "health",
        "leisure",
        "charity",
        "other"
    };

    private static final String[] EXPENSE_CATEGORY_LABELS = {
        "Food & Dining",
        "Groceries",
        "Transport",
        "Bills & Utilities",
        "Shopping",
        "Health & Care",
        "Leisure",
        "Charity & Giving",
        "Other"
    };

    private static final String[] PAYMENT_METHODS = {
        "Card",
        "Cash",
        "Transfer"
    };

    private static final String[] TIME_CATEGORY_IDS = {
        "work",
        "family",
        "health",
        "learning",
        "prayer",
        "chores",
        "rest",
        "leisure"
    };

    private static final String[] TIME_CATEGORY_LABELS = {
        "Work & Focus",
        "Family & Social",
        "Fitness & Health",
        "Study & Reading",
        "Prayer & Reflection",
        "Errands & Chores",
        "Sleep & Rest",
        "Leisure & Screen"
    };

    private static final int[] CHUNK_MINUTES = { 5, 10, 20, 30, 60, 120, 240 };
    private static final int[] CHUNKS_DESC = { 240, 120, 60, 30, 20, 10, 5 };

    private boolean isTimeMode = false;
    private boolean isSyncingDuration = false;
    private final boolean[] chunkSelected = new boolean[CHUNK_MINUTES.length];

    private TextView dialogTitle;
    private TextView tabExpense;
    private TextView tabTime;
    private LinearLayout expenseContainer;
    private LinearLayout timeContainer;
    private Button saveBtn;

    private EditText amountInput;
    private EditText noteInput;
    private Spinner categorySpinner;
    private Spinner methodSpinner;

    private EditText hoursInput;
    private EditText minutesInput;
    private TextView totalTimeLabel;
    private EditText timeTitleInput;
    private Spinner timeCategorySpinner;
    private EditText timeNoteInput;
    private Button[] chunkButtons;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        supportRequestWindowFeature(Window.FEATURE_NO_TITLE);
        setContentView(R.layout.activity_quick_log);

        if (getWindow() != null) {
            getWindow().setLayout(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.WRAP_CONTENT
            );
            getWindow().setSoftInputMode(
                WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE |
                WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
            );
        }

        String currency = HisabWidgetStorage.getCurrencySymbol(this);

        dialogTitle = findViewById(R.id.quick_dialog_title);
        tabExpense = findViewById(R.id.quick_tab_expense);
        tabTime = findViewById(R.id.quick_tab_time);
        expenseContainer = findViewById(R.id.quick_expense_container);
        timeContainer = findViewById(R.id.quick_time_container);

        TextView currencyPrefix = findViewById(R.id.quick_currency_prefix);
        currencyPrefix.setText(currency);

        amountInput = findViewById(R.id.quick_amount_input);
        noteInput = findViewById(R.id.quick_note_input);
        categorySpinner = findViewById(R.id.quick_category_spinner);
        methodSpinner = findViewById(R.id.quick_method_spinner);

        hoursInput = findViewById(R.id.quick_hours_input);
        minutesInput = findViewById(R.id.quick_minutes_input);
        totalTimeLabel = findViewById(R.id.quick_time_total_label);
        TextView clearTimeBtn = findViewById(R.id.quick_time_clear);
        timeTitleInput = findViewById(R.id.quick_time_title_input);
        timeCategorySpinner = findViewById(R.id.quick_time_category_spinner);
        timeNoteInput = findViewById(R.id.quick_time_note_input);

        chunkButtons = new Button[] {
            findViewById(R.id.quick_chunk_5),
            findViewById(R.id.quick_chunk_10),
            findViewById(R.id.quick_chunk_20),
            findViewById(R.id.quick_chunk_30),
            findViewById(R.id.quick_chunk_60),
            findViewById(R.id.quick_chunk_120),
            findViewById(R.id.quick_chunk_240)
        };

        Button cancelBtn = findViewById(R.id.quick_btn_cancel);
        saveBtn = findViewById(R.id.quick_btn_save);

        ArrayAdapter<String> expenseCatAdapter = new ArrayAdapter<>(
            this,
            android.R.layout.simple_spinner_item,
            EXPENSE_CATEGORY_LABELS
        );
        expenseCatAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        categorySpinner.setAdapter(expenseCatAdapter);

        ArrayAdapter<String> methodAdapter = new ArrayAdapter<>(
            this,
            android.R.layout.simple_spinner_item,
            PAYMENT_METHODS
        );
        methodAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        methodSpinner.setAdapter(methodAdapter);

        ArrayAdapter<String> timeCatAdapter = new ArrayAdapter<>(
            this,
            android.R.layout.simple_spinner_item,
            TIME_CATEGORY_LABELS
        );
        timeCatAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        timeCategorySpinner.setAdapter(timeCatAdapter);

        tabExpense.setOnClickListener(v -> setMode(false));
        tabTime.setOnClickListener(v -> setMode(true));

        for (int i = 0; i < chunkButtons.length; i++) {
            final int index = i;
            chunkButtons[i].setOnClickListener(v -> toggleChunk(index));
        }

        clearTimeBtn.setOnClickListener(v -> clearDuration());

        TextWatcher durationWatcher = new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {}

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {}

            @Override
            public void afterTextChanged(Editable s) {
                if (isSyncingDuration) return;
                syncChunksFromInputs();
            }
        };
        hoursInput.addTextChangedListener(durationWatcher);
        minutesInput.addTextChangedListener(durationWatcher);

        String requestedMode = getIntent() != null ? getIntent().getStringExtra(EXTRA_MODE) : null;
        setMode("time".equalsIgnoreCase(requestedMode));
        refreshChunkVisuals();
        updateTotalLabel(0);

        cancelBtn.setOnClickListener(v -> finish());

        saveBtn.setOnClickListener(v -> {
            if (isTimeMode) {
                saveTimeLog();
            } else {
                saveExpense(currency);
            }
        });
    }

    private void setMode(boolean timeMode) {
        isTimeMode = timeMode;
        if (timeMode) {
            expenseContainer.setVisibility(View.GONE);
            timeContainer.setVisibility(View.VISIBLE);
            dialogTitle.setText("Quick Log Time");
            saveBtn.setText("Save time log");

            tabTime.setBackgroundResource(R.drawable.widget_mode_active);
            tabTime.setTextColor(Color.parseColor("#0F172A"));
            tabExpense.setBackground(null);
            tabExpense.setTextColor(Color.parseColor("#475569"));
            timeTitleInput.requestFocus();
        } else {
            timeContainer.setVisibility(View.GONE);
            expenseContainer.setVisibility(View.VISIBLE);
            dialogTitle.setText("Quick Log Expense");
            saveBtn.setText("Save expense");

            tabExpense.setBackgroundResource(R.drawable.widget_mode_active);
            tabExpense.setTextColor(Color.parseColor("#0F172A"));
            tabTime.setBackground(null);
            tabTime.setTextColor(Color.parseColor("#475569"));
            amountInput.requestFocus();
        }
    }

    private void toggleChunk(int index) {
        chunkSelected[index] = !chunkSelected[index];
        int totalMinutes = 0;
        for (int i = 0; i < CHUNK_MINUTES.length; i++) {
            if (chunkSelected[i]) {
                totalMinutes += CHUNK_MINUTES[i];
            }
        }
        isSyncingDuration = true;
        hoursInput.setText(String.valueOf(totalMinutes / 60));
        minutesInput.setText(String.valueOf(totalMinutes % 60));
        hoursInput.setError(null);
        minutesInput.setError(null);
        isSyncingDuration = false;
        updateTotalLabel(totalMinutes);
        refreshChunkVisuals();
    }

    private void clearDuration() {
        for (int i = 0; i < chunkSelected.length; i++) {
            chunkSelected[i] = false;
        }
        isSyncingDuration = true;
        hoursInput.setText("0");
        minutesInput.setText("0");
        hoursInput.setError(null);
        minutesInput.setError(null);
        isSyncingDuration = false;
        updateTotalLabel(0);
        refreshChunkVisuals();
    }

    private void syncChunksFromInputs() {
        int total = getManualTotalMinutes();
        for (int i = 0; i < chunkSelected.length; i++) {
            chunkSelected[i] = false;
        }
        if (total > 0 && total <= 485 && total % 5 == 0) {
            int rem = total;
            boolean[] matched = new boolean[CHUNK_MINUTES.length];
            for (int chunk : CHUNKS_DESC) {
                if (rem >= chunk) {
                    rem -= chunk;
                    for (int idx = 0; idx < CHUNK_MINUTES.length; idx++) {
                        if (CHUNK_MINUTES[idx] == chunk) {
                            matched[idx] = true;
                            break;
                        }
                    }
                }
            }
            if (rem == 0) {
                System.arraycopy(matched, 0, chunkSelected, 0, CHUNK_MINUTES.length);
            }
        }
        updateTotalLabel(total);
        refreshChunkVisuals();
    }

    private void refreshChunkVisuals() {
        for (int i = 0; i < chunkButtons.length; i++) {
            Button btn = chunkButtons[i];
            if (chunkSelected[i]) {
                boolean isHour = CHUNK_MINUTES[i] >= 60;
                btn.setBackgroundResource(
                    isHour ? R.drawable.widget_chunk_hr_active : R.drawable.widget_chunk_min_active
                );
                btn.setTextColor(Color.WHITE);
            } else {
                btn.setBackgroundResource(R.drawable.widget_chunk_idle);
                btn.setTextColor(Color.parseColor("#334155"));
            }
        }
    }

    private void updateTotalLabel(int totalMinutes) {
        totalTimeLabel.setText(HisabWidgetStorage.formatDuration(totalMinutes));
    }

    private int parseNonNegativeInt(EditText field) {
        String raw = field.getText() != null ? field.getText().toString().trim() : "";
        if (raw.isEmpty()) return 0;
        try {
            return Math.max(0, Integer.parseInt(raw));
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private int getManualTotalMinutes() {
        return parseNonNegativeInt(hoursInput) * 60 + parseNonNegativeInt(minutesInput);
    }

    private void saveExpense(String currency) {
        String rawAmount = amountInput.getText().toString().trim();
        if (TextUtils.isEmpty(rawAmount)) {
            amountInput.setError("Enter amount");
            amountInput.requestFocus();
            return;
        }

        double amount;
        try {
            amount = Double.parseDouble(rawAmount);
        } catch (NumberFormatException e) {
            amountInput.setError("Invalid amount");
            return;
        }

        if (amount <= 0) {
            amountInput.setError("Must be greater than 0");
            return;
        }

        int catIndex = categorySpinner.getSelectedItemPosition();
        String categoryId = EXPENSE_CATEGORY_IDS[Math.max(0, Math.min(catIndex, EXPENSE_CATEGORY_IDS.length - 1))];
        String categoryLabel = EXPENSE_CATEGORY_LABELS[Math.max(0, Math.min(catIndex, EXPENSE_CATEGORY_LABELS.length - 1))];

        int methodIndex = methodSpinner.getSelectedItemPosition();
        String method = PAYMENT_METHODS[Math.max(0, Math.min(methodIndex, PAYMENT_METHODS.length - 1))];

        String note = noteInput.getText().toString().trim();
        if (note.isEmpty()) {
            note = categoryLabel;
        }

        HisabWidgetStorage.addPendingExpense(this, note, amount, categoryId, method);
        ExpenseWidgetProvider.updateAllWidgets(this);

        Toast.makeText(
            this,
            "Saved " + HisabWidgetStorage.formatAmount(amount, currency) + " · " + note,
            Toast.LENGTH_SHORT
        ).show();
        finish();
    }

    private void saveTimeLog() {
        int totalMinutes = getManualTotalMinutes();
        if (totalMinutes <= 0) {
            minutesInput.setError("Add duration");
            minutesInput.requestFocus();
            Toast.makeText(this, "Tap time chunks or enter minutes", Toast.LENGTH_SHORT).show();
            return;
        }
        if (totalMinutes > 1440) {
            hoursInput.setError("Max 24 hrs");
            hoursInput.requestFocus();
            return;
        }

        int catIndex = timeCategorySpinner.getSelectedItemPosition();
        String categoryId = TIME_CATEGORY_IDS[Math.max(0, Math.min(catIndex, TIME_CATEGORY_IDS.length - 1))];
        String categoryLabel = TIME_CATEGORY_LABELS[Math.max(0, Math.min(catIndex, TIME_CATEGORY_LABELS.length - 1))];

        String title = timeTitleInput.getText().toString().trim();
        if (title.isEmpty()) {
            title = categoryLabel;
        }
        String note = timeNoteInput.getText().toString().trim();

        HisabWidgetStorage.addPendingTimeLog(this, title, totalMinutes, categoryId, note);

        Toast.makeText(
            this,
            "Logged " + HisabWidgetStorage.formatDuration(totalMinutes) + " · " + title,
            Toast.LENGTH_SHORT
        ).show();
        finish();
    }
}
