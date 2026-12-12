// Money shown as a profit or loss, e.g. +£12.50, -£4.00, £0.00.
export function formatPnL(amount) {
  const sign = amount > 0 ? '+' : amount < 0 ? '-' : '';
  return `${sign}£${Math.abs(amount).toFixed(2)}`;
}

// Whole pounds for chart axis labels, e.g. £20, -£40.
export function formatPounds(amount) {
  return amount < 0 ? `-£${Math.abs(amount)}` : `£${amount}`;
}

// The server keeps every amount in pence (whole numbers), so £20.50 travels as 2050.
// These turn pence into text for the screen, e.g. 2050 → £20.50 and 123456 → £1,234.56.
export function formatPence(pence) {
  const pounds = (Math.abs(pence) / 100).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',');
  return `${pence < 0 ? '-' : ''}£${pounds}`;
}

// A profit or loss in pence, always with a sign, e.g. +£12.50, -£4.00, £0.00.
export function formatPencePnL(pence) {
  const sign = pence > 0 ? '+' : '';
  return `${sign}${formatPence(pence)}`;
}
