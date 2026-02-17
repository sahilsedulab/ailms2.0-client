/**
 * Utility functions for number formatting and display
 */

/**
 * Format large numbers with appropriate suffixes (K, M, B)
 * @param value - The number to format (can be undefined)
 * @returns Formatted string with suffix or the original number with locale formatting
 * 
 * @example
 * formatNumber(1234) => "1.2K"
 * formatNumber(1234567) => "1.23M"
 * formatNumber(1234567890) => "1.23B"
 * formatNumber(123) => "123"
 * formatNumber(undefined) => 0
 */
export const formatNumber = (value: number | undefined): string | number => {
  if (!value) return 0;
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
};