'use strict';

const { createDecipheriv } = require('node:crypto');
const sealed = require('./protection-course.sealed.json');

function read() {
  const key = String(process.env.TP_PROTECTION_COURSE_KEY || '').trim();
  if (!/^[0-9a-f]{64}$/i.test(key)) return null;
  try {
    const cipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), Buffer.from(sealed.iv, 'base64'));
    cipher.setAuthTag(Buffer.from(sealed.tag, 'base64'));
    return Buffer.concat([cipher.update(Buffer.from(sealed.data, 'base64')), cipher.final()]).toString('utf8');
  } catch (_) {
    return null;
  }
}

module.exports = { read };
