const fractions = { '¼': 1/4, '½': 1/2, '¾': 3/4, '⅓': 1/3, '⅔': 2/3, '⅛': 1/8, '⅜': 3/8, '⅝': 5/8, '⅞': 7/8 };
const numeric = String.raw`(?:\d+\s+\d+\s*\/\s*\d+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+\s*\/\s*\d+|\d+(?:[,.]\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])`;
const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2, useGrouping: false });

function value(raw) {
  const ratio = raw.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
  if (ratio) return Number(ratio[1] || 0) + Number(ratio[2]) / Number(ratio[3]);
  const symbol = raw.at(-1);
  if (symbol in fractions) return Number(raw.slice(0,-1).trim()) + fractions[symbol];
  return Number(raw.replace(',', '.'));
}

function display(n) {
  const whole = Math.floor(n);
  const fraction = Object.entries(fractions).find(([, v]) => Math.abs(n-whole-v) < 1e-8);
  if (fraction) return (whole ? whole + ' ' : '') + fraction[0];
  return format.format(n);
}

export function scaleIngredient(input, factor, render = display) {
  if ((factor === 1 && render === display) || !Number.isFinite(factor) || factor <= 0) return input;
  const amount = new RegExp(`^(${numeric})(?![\\d%°])`, 'u');
  const range = new RegExp(`^(\\s*(?:(?:kg|mg|g|ml|cl|dl|l)\\s*)?(?:[à–—-])\\s*)(${numeric})(?![\\d%°])`, 'iu');
  const writeAmount = (n, end) => {
    const scaled = value(n)*factor;
    const unitSpace = /^(?:kg|mg|g|ml|cl|dl|l)\b/i.test(end) ? ' ' : '';
    return Number.isFinite(scaled) && scaled > 0 ? render(scaled,end)+unitSpace : n;
  };
  const quantity = (chunk) => {
    const m = chunk.match(amount);
    if (!m) return chunk;
    let tail = chunk.slice(m[0].length);
    const r = tail.match(range);
    if (r) {
      const after = tail.slice(r[0].length);
      tail = r[1]+writeAmount(r[2],after)+after;
    }
    return writeAmount(m[1],tail)+tail;
  };
  // Keep the text, temperatures, percentages, flour grades and URLs intact.
  let line = input.replace(/^(\s*(?:(?:environ|env\.)\s+|pour la sauce\s*:\s*)?)(.*)$/iu, (_, pre, rest) => pre+quantity(rest));
  const lead = new RegExp(`^\\s*(?:(?:environ|env\\.)\\s+|pour la sauce\\s*:\\s*)?${numeric}`, 'iu');
  if (lead.test(input)) {
    const other = new RegExp(`(\\s+ou\\s+|\\s*[,;+]\\s+)(${numeric})(?![\\d%°])(?=\\s|[a-zà-ÿ])`,'giu');
    line = line.replace(other,(match, sep, n, offset, full) => {
      if (full.slice(0,offset).lastIndexOf('](')>full.slice(0,offset).lastIndexOf(')')) return match;
      const after = full.slice(offset+match.length);
      return sep+writeAmount(n,after);
    });
  } else {
    line = line.replace(/(\bpour\s+)(\d+)\s+(personnes?)/iu, (_, pre, n) => {
      const scaled = Number(n)*factor;
      return pre+render(scaled,'')+' '+(scaled === 1 ? 'personne' : 'personnes');
    });
  }
  return line;
}

// Return a leading amount without interpreting ranges as exact quantities.
export function readQuantity(text) {
  const match = text.match(new RegExp(`^(${numeric})(?![\\d%°])`,'u'));
  if(!match) return null;
  const amount = value(match[1]);
  const rest = text.slice(match[0].length).trim();
  if(!Number.isFinite(amount) || amount<=0 || /^(?:(?:kg|mg|g|ml|cl|dl|l)\s*)?(?:à\s|[-–—])/i.test(rest))return null;
  return {amount,rest};
}
