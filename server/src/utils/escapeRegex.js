/**
 * User input goes into a RegExp for product search. Unescaped, "." would match
 * everything and pathological input becomes a ReDoS vector.
 */
export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
