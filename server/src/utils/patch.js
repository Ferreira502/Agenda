export function hasOwn(body, key) {
  return Object.prototype.hasOwnProperty.call(body ?? {}, key);
}

export function optionalValue(body, key, fallback) {
  return hasOwn(body, key) ? body[key] : fallback;
}
