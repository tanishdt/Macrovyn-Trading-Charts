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

  // Index bars by timestamp for fast lookup
  const timeMaps: Record<string, Map<number, Bar>> = {};
  const allTimestampsSet = new Set<number>();

  for (const sym of symbols) {
    const bars = seriesData[sym] || [];
    const map = new Map<number, Bar>();
    for (const b of bars) {
      map.set(b.time, b);
      allTimestampsSet.add(b.time);
    }
    timeMaps[sym] = map;
  }

  // Sorted list of timestamps
  const timestamps = Array.from(allTimestampsSet).sort((a, b) => a - b);
  const resultBars: Bar[] = [];

  for (const t of timestamps) {
    const openValues: Record<string, number> = {};
    const highValues: Record<string, number> = {};
    const lowValues: Record<string, number> = {};
    const closeValues: Record<string, number> = {};
    let missing = false;

    for (const sym of symbols) {
      const b = timeMaps[sym].get(t);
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

    if (open !== null && high !== null && low !== null && close !== null) {
      const trueHigh = Math.max(open, high, low, close);
      const trueLow = Math.min(open, high, low, close);
      resultBars.push({
        time: t,
        open: Number(open.toFixed(4)),
        high: Number(trueHigh.toFixed(4)),
        low: Number(trueLow.toFixed(4)),
        close: Number(close.toFixed(4))
      });
    }
  }

  return resultBars;
}
