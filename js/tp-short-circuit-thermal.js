/* IEC 60076-5:2006, 4.1.5 eq. (4); average copper winding temperature. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TPShortCircuitThermal = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function copperFinalTemperature(j, seconds, initialC) {
    if (![j, seconds, initialC].every(Number.isFinite) || j < 0 || seconds < 0 || seconds > 10 || initialC <= -235) return NaN;
    const exposure = j * j * seconds;
    if (!Number.isFinite(exposure) || exposure >= 106000) return NaN;
    return initialC + 2 * (initialC + 235) * exposure / (106000 - exposure);
  }
  return { copperFinalTemperature };
});
