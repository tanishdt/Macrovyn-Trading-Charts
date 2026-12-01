import { Bar } from '@/types';

export function isExpression(symbol: string): boolean {
  // An expression has arithmetic operators with spaces or parentheses or slash
  return /\s[\+\-\*\/]\s|\/|\(|\)/.test(symbol);
}

export function extractSymbolsFromExpression(expr: string): string[] {
  const tokens = tokenize(expr);
  const syms = tokens.filter(t => t.type === 'SYMBOL').map(t => t.value);
  return [...new Set(syms)];
}

interface Token {
  type: 'SYMBOL' | 'OP' | 'LPAREN' | 'RPAREN' | 'NUMBER';
  value: string;
}

export function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }

    // Check if '-' is part of a ticker (e.g. DX-Y.NYB, BRK-B) or an operator
    const isTickerHyphen =
      ch === '-' &&
      i > 0 &&
      i < expr.length - 1 &&
      /[a-zA-Z0-9]/.test(expr[i - 1]) &&
      /[a-zA-Z0-9]/.test(expr[i + 1]);

    if (['+', '-', '*', '/'].includes(ch) && !isTickerHyphen) {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    // Read full symbol or number token
    let str = '';
    while (i < expr.length) {
      const c = expr[i];
      if (/\s/.test(c) || c === '(' || c === ')') break;
      const innerHyphen =
        c === '-' &&
        i > 0 &&
        i < expr.length - 1 &&
        /[a-zA-Z0-9]/.test(expr[i - 1]) &&
        /[a-zA-Z0-9]/.test(expr[i + 1]);
      if (['+', '-', '*', '/'].includes(c) && !innerHyphen) break;
      str += c;
      i++;
    }

    if (/^\d+(\.\d+)?$/.test(str)) {
      tokens.push({ type: 'NUMBER', value: str });
    } else if (str.length > 0) {
      tokens.push({ type: 'SYMBOL', value: str });
    }
  }

  return tokens;
}

// Convert Infix to Postfix (Shunting-Yard)
export function toPostfix(tokens: Token[]): Token[] {
  const output: Token[] = [];
  const opStack: Token[] = [];
  const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };

  for (const token of tokens) {
    if (token.type === 'SYMBOL' || token.type === 'NUMBER') {
      output.push(token);
    } else if (token.type === 'OP') {
      while (
        opStack.length > 0 &&
        opStack[opStack.length - 1].type === 'OP' &&
        precedence[opStack[opStack.length - 1].value] >= precedence[token.value]
      ) {
        output.push(opStack.pop()!);
      }
      opStack.push(token);
    } else if (token.type === 'LPAREN') {
      opStack.push(token);
    } else if (token.type === 'RPAREN') {
      while (opStack.length > 0 && opStack[opStack.length - 1].type !== 'LPAREN') {
        output.push(opStack.pop()!);
      }
      if (opStack.length > 0 && opStack[opStack.length - 1].type === 'LPAREN') {
        opStack.pop();
      }
    }
  }

  while (opStack.length > 0) {
    output.push(opStack.pop()!);
  }

  return output;
}

// Evaluate postfix for a specific timestamp
export function evaluatePostfix(
  postfix: Token[],
  values: Record<string, number>
): number | null {
  const stack: number[] = [];

  for (const token of postfix) {
    if (token.type === 'NUMBER') {
      stack.push(parseFloat(token.value));
    } else if (token.type === 'SYMBOL') {
      const v = values[token.value];
      if (v === undefined || isNaN(v)) return null;
      stack.push(v);
    } else if (token.type === 'OP') {
      if (stack.length < 2) return null;
      const b = stack.pop()!;
      const a = stack.pop()!;
      let res = 0;
      switch (token.value) {
        case '+': res = a + b; break;
        case '-': res = a - b; break;
        case '*': res = a * b; break;
        case '/':
          if (b === 0) return null;
          res = a / b;
          break;
        default: return null;
      }
      stack.push(res);
    }
  }

  return stack.length === 1 ? stack[0] : null;
}

// Align series by timestamp and compute resulting composite Bars
export function evaluateExpressionBars(
  expr: string,
  seriesData: Record<string, Bar[]>
): Bar[] {
  const tokens = tokenize(expr);
  const postfix = toPostfix(tokens);
  const symbols = extractSymbolsFromExpression(expr);

  if (symbols.length === 0) return [];

  const timeMaps: Record<string, Map<number, Bar>> = {};
  const sortedSeries: Record<string, Bar[]> = {};
  const dayMaps: Record<string, Map<string, Bar>> = {};
  const allTimestampsSet = new Set<number>();

  for (const sym of symbols) {
    const raw = seriesData[sym] || [];
    if (raw.length === 0) return [];
    const sorted = [...raw].sort((a, b) => a.time - b.time);
    sortedSeries[sym] = sorted;

    const map = new Map<number, Bar>();
    const dMap = new Map<string, Bar>();
    for (const b of sorted) {
      map.set(b.time, b);
      const dayKey = new Date(b.time * 1000).toISOString().slice(0, 10);
      dMap.set(dayKey, b);
      allTimestampsSet.add(b.time);
    }
    timeMaps[sym] = map;
    dayMaps[sym] = dMap;
  }

  const timestamps = Array.from(allTimestampsSet).sort((a, b) => a - b);

  const computeAtBarMap = (
    targetTimestamps: number[],
    getter: (sym: string, t: number) => Bar | undefined
  ): Bar[] => {
    const out: Bar[] = [];
    for (const t of targetTimestamps) {
      const openValues: Record<string, number> = {};
      const highValues: Record<string, number> = {};
      const lowValues: Record<string, number> = {};
      const closeValues: Record<string, number> = {};
      let missing = false;

      for (const sym of symbols) {
        const b = getter(sym, t);
        if (!b) {
          missing = true;
          break;
        }
        openValues[sym] = b.open;
        highValues[sym] = b.high;
        lowValues[sym] = b.low;
        closeValues[sym] = b.close;
      }

      if (missing) continue;

      const open = evaluatePostfix(postfix, openValues);
      const high = evaluatePostfix(postfix, highValues);
      const low = evaluatePostfix(postfix, lowValues);
      const close = evaluatePostfix(postfix, closeValues);

      if (
        open !== null && isFinite(open) &&
        high !== null && isFinite(high) &&
        low !== null && isFinite(low) &&
        close !== null && isFinite(close)
      ) {
        const trueHigh = Math.max(open, high, low, close);
        const trueLow = Math.min(open, high, low, close);
        out.push({
          time: t,
          open: Number(open.toPrecision(10)),
          high: Number(trueHigh.toPrecision(10)),
          low: Number(trueLow.toPrecision(10)),
          close: Number(close.toPrecision(10))
        });
      }
    }
    return out;
  };

  // 1. Primary exact-timestamp intersection
  const exactResult = computeAtBarMap(timestamps, (sym, t) => timeMaps[sym].get(t));
  if (exactResult.length >= 2 || exactResult.length === timestamps.length) {
    return exactResult;
  }

  // 2. Fallback alignment across overlapping dates via UTC date match or prior-bar carry-forward
  const rawOverlapStart = Math.max(...symbols.map(s => sortedSeries[s][0].time));
  const rawOverlapEnd = Math.min(...symbols.map(s => sortedSeries[s][sortedSeries[s].length - 1].time));
  const overlapStart = Math.floor(rawOverlapStart / 86400) * 86400;
  const overlapEnd = rawOverlapEnd + 86400;
  if (overlapStart > overlapEnd) {
    return exactResult;
  }

  const baseSym = symbols[0];
  const baseTimestamps = sortedSeries[baseSym]
    .filter(b => b.time >= overlapStart && b.time <= overlapEnd)
    .map(b => b.time);

  const cursors: Record<string, number> = {};
  symbols.forEach(s => {
    cursors[s] = 0;
  });

  return computeAtBarMap(baseTimestamps, (sym, t) => {
    const exact = timeMaps[sym].get(t);
    if (exact) return exact;

    const dayKey = new Date(t * 1000).toISOString().slice(0, 10);
    const sameDay = dayMaps[sym].get(dayKey);
    if (sameDay) return sameDay;

    const arr = sortedSeries[sym];
    let idx = cursors[sym];
    while (idx + 1 < arr.length && arr[idx + 1].time <= t) {
      idx++;
    }
    cursors[sym] = idx;
    return arr[idx].time <= t ? arr[idx] : undefined;
  });
}
