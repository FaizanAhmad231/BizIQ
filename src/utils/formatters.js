/**
 * Formats bytes into a human-readable file size string.
 * @param {number} bytes - Size in bytes.
 * @returns {string} Formatted size (e.g., "1.2 MB", "45 KB").
 */
export const formatBytes = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Formats a Date object or timestamp into "HH:MM".
 * @param {Date|string|number} date - Input date.
 * @returns {string} Time string.
 */
export const formatTime = (date) => {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};
