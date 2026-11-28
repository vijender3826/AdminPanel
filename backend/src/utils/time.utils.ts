/**
 * Utility to handle Indian Standard Time (IST)
 */

// Returns current IST Date object
export const getISTDate = (): Date => {
  const now = new Date();
  const istOffset = 5.5 * 60; // IST offset in minutes
  return new Date(now.getTime() + istOffset * 60 * 1000);
};

// Converts any given UTC date to IST
export const toIST = (date: Date | string): Date => {
  if (!date) return new Date();
  const utc = new Date(date);
  const istOffset = 5.5 * 60;
  return new Date(utc.getTime() + istOffset * 60 * 1000);
};

// Get timestamp difference in IST
export const getISTDiff = (
  end: Date | string,
  start?: Date | string
): number => {
  const endIST = toIST(end);
  const startIST = start ? toIST(start) : getISTDate();
  return endIST.getTime() - startIST.getTime();
};
