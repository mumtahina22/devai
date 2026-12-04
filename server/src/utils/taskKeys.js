// Finds task keys in text. "feat: login endpoint [DEV-024]" or "feature/DEV-024-login" -> ['DEV-24']
module.exports = function extractKeys(text = '') {
  const keys = new Set();
  for (const match of String(text).matchAll(/\b([A-Z]{2,6})-(\d+)\b/g)) keys.add(`${match[1]}-${Number(match[2])}`);
  return [...keys];
};
