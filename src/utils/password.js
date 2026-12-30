export function evaluatePassword(pw = '') {
  const checks = {
    length: pw.length >= 8,
    caseMix: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
    number: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  };
  const rawScore = Object.values(checks).filter(Boolean).length;
  const score = pw.length < 8 ? Math.min(rawScore, 1) : rawScore;
  const levels = [
    { label: 'Weak', key: 'weak', pct: 20 },
    { label: 'Weak', key: 'weak', pct: 28 },
    { label: 'Normal', key: 'normal', pct: 55 },
    { label: 'Good', key: 'good', pct: 78 },
    { label: 'Strong', key: 'strong', pct: 100 },
  ];
  const level = pw.length === 0 ? { label: '', key: '', pct: 0 } : levels[score];
  const accepted = pw.length >= 8 && score >= 2;
  return { checks, score, level, accepted };
}
