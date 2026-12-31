'use strict';
/* PDF upgrade coupons that must never be applied by TransformerPath checkout.
 * Stripe still holds the coupons until the account holder deletes or restricts
 * them. This module only stops repository checkout code from attaching them.
 */
const BLOCKED = {
  '322YqX2r': true,
  xSwlzOEM: true
};

function isBlockedCoupon(id) {
  return !!BLOCKED[String(id || '').trim()];
}

function assertCouponAllowed(id) {
  if (isBlockedCoupon(id)) {
    const err = new Error('coupon is not available for checkout');
    err.code = 'coupon_blocked';
    throw err;
  }
}

module.exports = { isBlockedCoupon: isBlockedCoupon, assertCouponAllowed: assertCouponAllowed };
