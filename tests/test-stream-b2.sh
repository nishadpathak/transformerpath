#!/usr/bin/env bash
# STREAM B2 gate tests — run against the MERGED tree (repo root) after the
# fix-all batches land, or against the staging files/ tree by passing it as $1.
# Every assertion must pass; any FAIL blocks the push.
set -u
ROOT="${1:-.}"
fail=0
chk_absent() { # pattern, file-or-glob...
  local pat="$1"; shift
  if grep -r --include='*.html' -F "$pat" "$@" >/dev/null 2>&1; then
    echo "FAIL (present): $pat in $*"; fail=1
  else echo "ok (absent): $pat"; fi
}
chk_present() {
  local pat="$1"; shift
  if grep -r --include='*.html' -F "$pat" "$@" >/dev/null 2>&1; then
    echo "ok (present): $pat"
  else echo "FAIL (missing): $pat in $*"; fail=1; fi
}
G="$ROOT/guides"
# F4 — verbatim fake strings gone from guides
chk_absent "manufacturer guidance, December 2026" "$G"
chk_absent "industry estimator" "$G/transformer-lead-times"
chk_absent "CIGRE fleet data" "$G"
chk_absent "10–25% of transformer failures" "$G"
chk_absent "the warmest commercial signal we tracked" "$G"
chk_absent "social-post stress case" "$G/data-centre-transformer-lead-times"
# F5 — invented bushing thresholds gone
chk_absent "twice the baseline warrants investigation" "$G/bushing-failure-oil-fire"
chk_absent "capacitance change above about 5% warrants action" "$G/bushing-failure-oil-fire"
chk_present "Technical Brochure 642, 2015" "$G/bushing-failure-oil-fire"
# Safety wording
chk_absent "Section can be isolated live" "$G"
chk_absent "short circuit to zero-sequence voltage" "$G"
chk_present "proven dead and earthed" "$G/radial-ring-interconnected-distribution"
# Test-category fixes
chk_absent "it is not a routine test repeated on every unit" "$G/transformer-qaqc-interview-questions"
chk_present "routine test repeated on every unit under IEC 60076-3" "$G/transformer-qaqc-interview-questions"
chk_absent "IEC 60076-2 assigns a four-letter code" "$G"
chk_absent "IEC 60076-2 defines the letter code" "$G"
# Template leak + Spanish non-word
chk_absent "To confirm" "$G/index.html" "$G/us-eu-grid-equipment"
chk_absent "desapareamiento" "$ROOT/es"
# F8 — bare thresholds no longer presented as settled practice
chk_absent "furan above roughly 4 mg/L signals advanced paper ageing" "$ROOT/learn/repair-path"
chk_present "IEC 61198" "$ROOT/learn/repair-path"
# Paths residue
chk_absent "can demand nearly double normal flux" "$ROOT/learn/physics/transients-inrush-resonance"
chk_absent "plus residual flux conditions" "$ROOT/learn/physics/short-circuit-forces"
chk_absent "B = 0.02 Wb, A = 0.01" "$ROOT/learn/physics/electric-magnetic-fields"
chk_absent "Water leaves thick insulation from the inside out" "$ROOT/learn/core-path"
exit $fail
