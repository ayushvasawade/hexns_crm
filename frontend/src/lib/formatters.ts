/**
 * Indian Rupee and Date formatting utilities
 */

export function formatINR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return "₹0";
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatINRWithDecimals(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) return "₹0.00";
  const num = Number(amount);
  const isNegative = num < 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.abs(num));
  return isNegative ? `-${formatted}` : formatted;
}

export function formatDate(dateString: string): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
}

/**
 * Converts numbers into Indian Currency words (Rupees and Paise)
 */
export function numberToWordsINR(amount: number): string {
  if (amount === 0) return "Zero Rupees Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen"
  ];

  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
  ];

  function convertTwoDigits(n: number): string {
    if (n < 20) return ones[n];
    const unit = n % 10;
    return tens[Math.floor(n / 10)] + (unit ? " " + ones[unit] : "");
  }

  function convertThreeDigits(n: number): string {
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    let res = "";
    if (hundred > 0) {
      res += ones[hundred] + " Hundred";
      if (rest > 0) res += " and ";
    }
    if (rest > 0) {
      res += convertTwoDigits(rest);
    }
    return res;
  }

  const rounded = Math.round(amount);
  let n = rounded;

  if (n < 0) return "Negative " + numberToWordsINR(-n);

  let output = "";

  const crore = Math.floor(n / 10000000);
  n %= 10000000;

  const lakh = Math.floor(n / 100000);
  n %= 100000;

  const thousand = Math.floor(n / 1000);
  n %= 1000;

  if (crore > 0) {
    output += convertTwoDigits(crore) + " Crore ";
  }

  if (lakh > 0) {
    output += convertTwoDigits(lakh) + " Lakh ";
  }

  if (thousand > 0) {
    output += convertTwoDigits(thousand) + " Thousand ";
  }

  if (n > 0) {
    output += convertThreeDigits(n) + " ";
  }

  return (output.trim() + " Rupees Only").toUpperCase();
}

/**
 * Format currency words in exact Indian Rupee Title Case (matching Zoho style):
 * e.g. "Indian Rupee Twenty-One Thousand Two Hundred Forty Only"
 */
export function formatIndianRupeesInWords(amount: number): string {
  if (isNaN(amount) || amount === 0) return "Indian Rupee Zero Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen"
  ];

  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
  ];

  function convertTwoDigits(n: number): string {
    if (n < 20) return ones[n];
    const unit = n % 10;
    return tens[Math.floor(n / 10)] + (unit ? " " + ones[unit] : "");
  }

  function convertThreeDigits(n: number): string {
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    let res = "";
    if (hundred > 0) {
      res += ones[hundred] + " Hundred";
      if (rest > 0) res += " ";
    }
    if (rest > 0) {
      res += convertTwoDigits(rest);
    }
    return res;
  }

  const rounded = Math.round(Math.abs(amount));
  let n = rounded;

  let output = "";

  const crore = Math.floor(n / 10000000);
  n %= 10000000;

  const lakh = Math.floor(n / 100000);
  n %= 100000;

  const thousand = Math.floor(n / 1000);
  n %= 1000;

  if (crore > 0) {
    output += convertTwoDigits(crore) + " Crore ";
  }

  if (lakh > 0) {
    output += convertTwoDigits(lakh) + " Lakh ";
  }

  if (thousand > 0) {
    output += convertTwoDigits(thousand) + " Thousand ";
  }

  if (n > 0) {
    output += convertThreeDigits(n) + " ";
  }

  return `Indian Rupee ${output.trim()} Only`;
}

export function formatDateDDMMYYYY(dateString: string): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateString;
  }
}

export function formatNumberWithDecimals(val: number | null | undefined): string {
  if (val === null || val === undefined || isNaN(Number(val))) return "0.00";
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(val));
}

export function getNextDocumentNumber(
  existingNumbers: Array<string | undefined | null>,
  prefix: string,
  startAt = 16
): string {
  const existingSet = new Set(
    existingNumbers
      .filter((n): n is string => Boolean(n))
      .map(n => n.trim().toLowerCase())
  );
  let maxSeq = startAt - 1;
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const prefixRegex = new RegExp(`^${escapedPrefix}(\\d+)$`, 'i');

  for (const raw of existingNumbers) {
    if (!raw) continue;
    const match = raw.trim().match(prefixRegex);
    if (match) {
      const parsed = parseInt(match[1], 10);
      // Ignore legacy 4-digit timestamp suffixes (e.g. 8264, 5259) so sequential numbering stays 16, 17, 18...
      if (!isNaN(parsed) && parsed >= startAt && parsed < 1000 && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  let candidate = maxSeq + 1;
  while (existingSet.has(`${prefix}${candidate}`.toLowerCase())) {
    candidate += 1;
  }

  return `${prefix}${candidate}`;
}
