import { saveTransaction } from "./import.js";

/**
 * Parses raw M-Pesa / Bank SMS text
 */
function parseSMS(smsText) {
  const cleanText = smsText.trim();

  // Extract Transaction ID (e.g., QJK389102K)
  const txIdMatch = cleanText.match(/^([A-Z0-9]{10})\s/i);
  const txId = txIdMatch ? txIdMatch[1].toUpperCase() : 'N/A';

  // Extract Amount specifically preceded by Ksh / KES
  const amountMatch = cleanText.match(/(?:Ksh|KES)\s?([\d,]+(?:\.\d{2})?)/i);
  let amount = 0;
  if (amountMatch) {
    amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  }

  // Determine Type (Income vs Expense)
  let type = 'expense';
  const lower = cleanText.toLowerCase();
  if (
    lower.includes('received') || 
    lower.includes('give') || 
    lower.includes('deposit') || 
    lower.includes('credited')
  ) {
    type = 'income';
  }

  // Extract Merchant / Recipient / Sender
  let recipient = 'M-Pesa / Bank Transaction';
  const merchantMatch = cleanText.match(/(?:paid to|sent to|received from|from)\s+([A-Za-z0-9\s\.\'-]+?)(?=\s+on|\s+at|\.|\d{4})/i);
  if (merchantMatch) {
    recipient = merchantMatch[1].trim();
  }

  // Extract Date/Time string if present or generate current
  const dateMatch = cleanText.match(/on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
  const txDate = dateMatch ? dateMatch[1] : new Date().toLocaleDateString('en-KE');

  return {
    txId,
    amount,
    type,
    recipient,
    date: txDate,
    rawText: cleanText
  };
}

// Bind UI listener once DOM content is ready
document.addEventListener('DOMContentLoaded', () => {
  const parseBtn = document.getElementById('parse-btn');
  if (!parseBtn) return;

  parseBtn.addEventListener('click', () => {
    const smsInput = document.getElementById('sms-input');
    const outputDiv = document.getElementById('parsed-output');
    
    if (!smsInput || !smsInput.value.trim()) {
      alert('Please paste an SMS message first.');
      return;
    }

    const parsed = parseSMS(smsInput.value);

    if (parsed.amount > 0) {
      outputDiv.innerHTML = `
        <div class="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-2 mt-3">
          <p class="text-sm"><strong>Transaction ID:</strong> ${parsed.txId}</p>
          <p class="text-sm"><strong>Type:</strong> <span class="uppercase font-bold ${parsed.type === 'income' ? 'text-green-600' : 'text-red-600'}">${parsed.type}</span></p>
          <p class="text-sm"><strong>Party:</strong> ${parsed.recipient}</p>
          <p class="text-sm"><strong>Amount:</strong> KES ${parsed.amount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}</p>
          <button id="save-parsed-btn" class="mt-2 w-full bg-indigo-600 text-white py-2 px-4 rounded-lg font-semibold hover:bg-indigo-700 transition">
            Confirm & Save to Dashboard
          </button>
        </div>
      `;

      // Save to the signed-in user's expenses in Firebase (shared helper in import.js)
      document.getElementById('save-parsed-btn').addEventListener('click', () => {
        saveTransaction({
          recipient: parsed.recipient,
          amount: parsed.amount,
          type: parsed.type,
          date: parsed.date,
          txCode: parsed.txId
        })
        .then(() => {
          alert('Transaction synced to Firebase successfully!');
          smsInput.value = '';
          outputDiv.innerHTML = '<p class="text-green-600 font-medium mt-2">✓ Expense saved in real time!</p>';
        })
        .catch((err) => {
          console.error("Firebase Sync Error:", err);
          alert('Failed to save transaction. Check browser console for details.');
        });
      });

    } else {
      outputDiv.innerHTML = '<p class="text-red-600 text-sm mt-2">Could not detect an amount (KES/Ksh). Please verify the message format.</p>';
    }
  });
});