'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync('rfq.html', 'utf8');

assert.match(src, /This pre-fills your request for TransformerPath review\. It does not contact the supplier or confirm a match\./);
assert.match(src, /Supplier preference for review:/);
assert.doesNotMatch(src, /Inquiry directed to:/);
assert.match(src, /Any later routing is manual, limited to at most 5 matched suppliers, and subject to your consent\. A reply is not guaranteed\./);
assert.match(src, /separate, redacted request summaries, not the form you submit/);
assert.match(src, /The RFQ consent below covers the listed form fields, not emailed files\./);
assert.match(src, /For confidential or restricted documents, ask how to share them before attaching anything/);
assert.match(src, /mailto:hello@transformerpath\.com\?subject='\+encodeURIComponent\(refNo\)/);
assert.equal((src.match(/<input[^>]+type="file"/gi) || []).length, 1);
assert.match(src, /name="spec_file"/);
assert.match(src, /not posted to the board or sent to suppliers unless you agree separately/);
assert.match(src, /enctype="multipart\/form-data"/);
assert.match(src, /specFile\.size > 7\*1024\*1024/);
assert.match(src, /if\(stage!=='offered' && stage!=='reply in' && stage!=='closed'\)/);
assert.doesNotMatch(src, /qualifiedMatchTrack\('offered'\)|Matched automatically\./);
assert.match(src, /TP_EVENT\('rfq_submitted', \{\}\)/);

const post = src.slice(src.indexOf("function notifyInbox()"), src.indexOf('    }).finally(function(){ if(button)'));
assert.match(post, /stored\.then\(function\(\)\{[\s\S]+Promise\.all\(\[notifyInbox\(\), reviewRequest\(\)\]\)/);
assert.match(post, /RFQ storage was not confirmed\. No supplier was contacted by this form/);

console.log('RFQ intake copy, reviewed stages, contact/attachment boundaries and storage order passed.');
