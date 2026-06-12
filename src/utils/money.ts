export const roundCurrency = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const formatMoney = (value: number, currency: string) => {
  const sign = value < 0 ? '-' : '';
  return `${sign}${currency}${Math.abs(value).toFixed(2)}`;
};

export const formatBb = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(1)} bb`;
