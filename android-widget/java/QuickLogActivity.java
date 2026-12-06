package com.hisabkitab.expensetracker;

import android.os.Bundle;
import android.text.TextUtils;
import android.view.Window;
import android.view.WindowManager;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;

public class QuickLogActivity extends AppCompatActivity {

    private static final String[] CATEGORY_IDS = {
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

    private static final String[] CATEGORY_LABELS = {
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

        TextView currencyPrefix = findViewById(R.id.quick_currency_prefix);
        currencyPrefix.setText(currency);

        EditText amountInput = findViewById(R.id.quick_amount_input);
        EditText noteInput = findViewById(R.id.quick_note_input);
        Spinner categorySpinner = findViewById(R.id.quick_category_spinner);
        Spinner methodSpinner = findViewById(R.id.quick_method_spinner);
        Button cancelBtn = findViewById(R.id.quick_btn_cancel);
        Button saveBtn = findViewById(R.id.quick_btn_save);

        ArrayAdapter<String> catAdapter = new ArrayAdapter<>(
            this,
            android.R.layout.simple_spinner_item,
            CATEGORY_LABELS
        );
        catAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        categorySpinner.setAdapter(catAdapter);

        ArrayAdapter<String> methodAdapter = new ArrayAdapter<>(
            this,
            android.R.layout.simple_spinner_item,
            PAYMENT_METHODS
        );
        methodAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        methodSpinner.setAdapter(methodAdapter);

        amountInput.requestFocus();

        cancelBtn.setOnClickListener(v -> finish());

        saveBtn.setOnClickListener(v -> {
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
            String categoryId = CATEGORY_IDS[Math.max(0, Math.min(catIndex, CATEGORY_IDS.length - 1))];
            String categoryLabel = CATEGORY_LABELS[Math.max(0, Math.min(catIndex, CATEGORY_LABELS.length - 1))];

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
        });
    }
}
