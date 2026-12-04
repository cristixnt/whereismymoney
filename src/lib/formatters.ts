export const getUserCurrency = () => {
  return localStorage.getItem('user_currency') || 'USD';
};

export const isPrivacyModeActive = () => {
  return localStorage.getItem('privacy_mode') === 'true';
};

export const getCurrencySymbol = (currency?: string) => {
  const activeCurrency = currency || getUserCurrency();
  const parts = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: activeCurrency,
  }).formatToParts(0);
  const currencyPart = parts.find(part => part.type === 'currency');
  return currencyPart ? currencyPart.value : '$';
};

export const formatCurrency = (amount: number | string, currency?: string, forceVisible = false) => {
  const activeCurrency = currency || getUserCurrency();
  if (!forceVisible && isPrivacyModeActive()) {
    return `${getCurrencySymbol(activeCurrency)} ••••`;
  }
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount)) return new Intl.NumberFormat(undefined, { style: 'currency', currency: activeCurrency }).format(0);
  
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: activeCurrency,
  }).format(numericAmount);
};

export const formatCurrencyWithSign = (amount: number | string, isIncome: boolean, currency?: string, forceVisible = false) => {
  const activeCurrency = currency || getUserCurrency();
  if (!forceVisible && isPrivacyModeActive()) {
    const sym = getCurrencySymbol(activeCurrency);
    return isIncome ? `+${sym} ••••` : `-${sym} ••••`;
  }
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount)) return new Intl.NumberFormat(undefined, { style: 'currency', currency: activeCurrency }).format(0);
  
  const formatted = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: activeCurrency,
    signDisplay: 'never'
  }).format(Math.abs(numericAmount));

  return isIncome ? `+${formatted}` : `-${formatted}`;
};

export const getLocaleSeparators = () => {
  const parts = new Intl.NumberFormat().formatToParts(1000.1);
  let thousandSeparator = parts.find(part => part.type === 'group')?.value || ',';
  let decimalSeparator = parts.find(part => part.type === 'decimal')?.value || '.';

  if (thousandSeparator === decimalSeparator) {
    thousandSeparator = decimalSeparator === ',' ? '.' : ',';
  }

  return { thousandSeparator, decimalSeparator };
};

export const clearUserSessionStorage = () => {
  localStorage.removeItem('user_currency');
  localStorage.removeItem('user_avatar');
  window.dispatchEvent(new Event('avatarUpdated'));
};
