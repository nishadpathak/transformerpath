'use strict';

const { recoveryHref, recoveryLesson } = require('../tp-learn');
const OLD_ACTIONS = /<p><a class="gate-buy" href="\/checkout\/\?product=learning"[^>]*>Unlock with Learning[^<]*<\/a><\/p>\s*<p[^>]*>Already paid\? Open the personal access link[^<]*<a href="\/learn\.html#access-help"[^>]*>Access help<\/a>\.<\/p>/;

function ensureDesignGateRecovery(html, lesson) {
  if (!recoveryLesson(lesson) || !html.includes('id="tp-chapter-gate"')) return html;
  const href = recoveryHref(lesson);
  const action = '<p><a class="gate-buy" data-tp-restore href="' + href +
    '">Already paid? Restore access</a></p>';
  if (html.includes(action)) return html;
  if (!OLD_ACTIONS.test(html)) throw new Error('Unrecognised design lesson gate: ' + lesson);
  return html.replace(OLD_ACTIONS, action +
    '\n<p style="color:#b8c4d4">Use the personal access link and purchase email to restore access on this device. Do not pay again.</p>' +
    '\n<p><a href="/checkout/?product=learning" style="color:#f5a623" data-upgrade="learning" data-track="learning_checkout_started" data-track-plan="Learning">New to Learning? See the $199 plan</a></p>');
}

module.exports = { ensureDesignGateRecovery };
