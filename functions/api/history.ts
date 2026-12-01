// Cloudflare Pages Function: /api/history
// Proxies official public macro APIs (FRED, ECB) and experimental market quotes

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*'
};

export const onRequest = async (context: any) => {
  const url = new URL(context.request.url);
  const symbol = url.searchParams.get('symbol');
  const interval = url.searchParams.get('interval') || '1d';
  const range = url.searchParams.get('range') || 'max';
  const period1 = url.searchParams.get('period1');
  const period2 = url.searchParams.get('period2');

  if (!symbol) {
    return new Response(JSON.stringify({ error: 'Missing symbol parameter' }), {
      status: 400,
      headers: CORS_HEADERS
    });
  }

  // Security guard: Only allow alphanumeric and approved ticker punctuation
  if (!/^[a-zA-Z0-9_\-\.\:\=\^\s\+\*\/]+$/.test(symbol)) {
    return new Response(JSON.stringify({ error: 'Invalid symbol format' }), {
      status: 400,
      headers: CORS_HEADERS
    });
  }

  // 1. Official European Central Bank (ECB) FX Data API
  if (symbol.startsWith('ECB:')) {
    const pair = symbol.replace('ECB:', '').trim().toUpperCase();
    // Format: EURUSD -> EXR/D.USD.EUR.SP00.A, EURINR -> EXR/D.INR.EUR.SP00.A
    const quoteCurrency = pair.replace(/^EUR/, '') || 'USD';
    const ecbUrl = `https://data-api.ecb.europa.eu/service/data/EXR/D.${encodeURIComponent(quoteCurrency)}.EUR.SP00.A?format=csvdata`;

    try {
      const res = await fetch(ecbUrl, {
        headers: {
          'User-Agent': 'MacrovynCharts/1.0',
          'Accept': 'text/csv,text/plain,*/*'
        }
      });

      if (!res.ok) {
        return new Response(JSON.stringify({ error: `ECB returned status ${res.status}` }), {
          status: res.status,
          headers: CORS_HEADERS
        });
      }

      const csvText = await res.text();
      const lines = csvText.trim().split('\n');
      if (lines.length < 2) {
        return new Response(JSON.stringify({ error: 'Empty ECB CSV response' }), {
          status: 502,
          headers: CORS_HEADERS
        });
      }

      const headers = lines[0].split(',').map(h => h.trim());
      const timeIdx = headers.indexOf('TIME_PERIOD');
      const valIdx = headers.indexOf('OBS_VALUE');

      const observations: Array<{ date: string; value: string }> = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        const dateStr = parts[timeIdx]?.trim();
        const valStr = parts[valIdx]?.trim();
        if (dateStr && valStr && !isNaN(parseFloat(valStr))) {
          observations.push({ date: dateStr, value: valStr });
        }
      }

      return new Response(JSON.stringify({ seriesId: symbol, observations }), {
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': 'public, max-age=3600, s-maxage=7200'
        }
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 502,
        headers: CORS_HEADERS
      });
    }
  }

  // 2. Official St. Louis Fed (FRED) CSV Data Endpoint
  if (symbol.startsWith('FRED:')) {
    const seriesId = symbol.replace('FRED:', '').trim();
    const fredUrl = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(seriesId)}`;

    try {
      const fredRes = await fetch(fredUrl, {
        headers: {
          'User-Agent': 'MacrovynCharts/1.0 (+https://charts.macrovyn.tanish.digital)',
          'Accept': 'text/csv,text/plain,*/*'
        }
      });

      if (!fredRes.ok) {
        return new Response(JSON.stringify({ error: `FRED returned status ${fredRes.status}` }), {
          status: fredRes.status,
          headers: CORS_HEADERS
        });
      }

      const csvText = await fredRes.text();
      const lines = csvText.trim().split('\n');
      const observations: Array<{ date: string; value: string }> = [];

      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        if (parts.length >= 2 && parts[1].trim() !== '.' && parts[1].trim() !== '') {
          observations.push({
            date: parts[0].trim(),
            value: parts[1].trim()
          });
        }
      }

      return new Response(JSON.stringify({ seriesId, observations }), {
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': 'public, max-age=3600, s-maxage=7200'
        }
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: CORS_HEADERS
      });
    }
  }

  // 3. Delayed Equity/Index Market Proxy
  const queryWindow =
    period1 !== null && period2 !== null && /^-?\d+$/.test(period1) && /^\d+$/.test(period2)
      ? `period1=${encodeURIComponent(period1)}&period2=${encodeURIComponent(period2)}`
      : `range=${encodeURIComponent(range)}`;
  const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${encodeURIComponent(interval)}&${queryWindow}&includePrePost=false`;

  try {
    const yahooRes = await fetch(yahooUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'application/json'
      }
    });

    if (!yahooRes.ok) {
      const fallbackUrl = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${encodeURIComponent(interval)}&${queryWindow}&includePrePost=false`;
      const fallbackRes = await fetch(fallbackUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json'
        }
      });

      if (!fallbackRes.ok) {
        return new Response(JSON.stringify({ error: `Upstream query failed: ${fallbackRes.status}` }), {
          status: fallbackRes.status,
          headers: CORS_HEADERS
        });
      }

      const body = await fallbackRes.text();
      return new Response(body, {
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': 'public, max-age=15, s-maxage=30'
        }
      });
    }

    const body = await yahooRes.text();
    return new Response(body, {
      headers: {
        ...CORS_HEADERS,
        'Cache-Control': 'public, max-age=15, s-maxage=30'
      }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 502,
      headers: CORS_HEADERS
    });
  }
};
