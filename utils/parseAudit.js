export function parseAudit(input) {
  if (!input || typeof input !== 'string') return [];

  const parts = input.trim().split(/\s+/);
  const records = [];

  for (let i = 0; i < parts.length; ) {
    const userId = parts[i];

    if (!/^\d+$/.test(userId)) {
      i++;
      continue;
    }

    const name = parts[i + 1];
    const k = parts[i + 2];
    const d = parts[i + 3];
    const a = parts[i + 4];

    if (!name || k === undefined || d === undefined || a === undefined) {
      i++;
      continue;
    }

    if (/^\d+$/.test(name)) {
      i++;
      continue;
    }

    if ([k, d, a].some(v => isNaN(v))) {
      i++;
      continue;
    }

    records.push({
      userId,
      name,
      k: Number(k),
      d: Number(d),
      a: Number(a),
    });

    i += 5;
  }

  return records;
}