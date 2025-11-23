import { NextRequest } from 'next/server';
import { questions } from '@/lib/questions';
import { results } from '@/lib/results';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const untrustedData = JSON.parse(body || '{}');
  const buttonIndex = untrustedData?.input?.buttonIndex || 0;
  const state = untrustedData?.untrustedData?.state || 'start'; // Сохраняем состояние в untrustedData

  let nextState = state;
  let scores: Record<string, number> = untrustedData?.untrustedData?.scores || { degen: 0, based: 0, normie: 0, alpha: 0, brainrot: 0, tren: 0, lambo: 0, rug: 0 };

  if (state === 'start') {
    nextState = 'q1';
  } else if (buttonIndex > 0 && state.startsWith('q')) {
    const qNum = parseInt(state[1]);
    const q = questions[qNum - 1];
    if (q && buttonIndex <= q.answers.length) {
      const answer = q.answers[buttonIndex - 1];
      Object.entries(answer.points).forEach(([key, pts]) => {
        scores[key] = (scores[key] || 0) + pts;
      });
      nextState = `q${qNum + 1}`;
    }
    if (nextState === 'q6') {
      // Финал: вычисляем результат
      const maxScore = Math.max(...Object.values(scores));
      const resultKey = Object.keys(scores).find(k => scores[k] === maxScore) || 'normie';
      const result = results.find(r => r.id === resultKey) || results[0];
      nextState = `result:${result.id}`;
    }
  } else if (state.startsWith('result:')) {
    // Кнопка "Поделиться" или "Повторить"
    if (buttonIndex === 1) {
      // Поделиться — возвращаем HTML с текстом для каста
      return new Response(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta property="fc:frame" content="vNext" />
            <meta property="fc:frame:post_url" content="https://warpcast.com" />
          </head>
          <body>
            <h1>Поделись своим мемкоином!</h1>
            <p>Я — ${state.split(':')[1].toUpperCase()}! Прошёл тест "Какой ты мемкоин на Farcaster?" 🚀 #DEGEN #Farcaster</p>
          </body>
        </html>
      `, { headers: { 'Content-Type': 'text/html' } });
    } else {
      nextState = 'start'; // Повторить тест
    }
  }

  const newUntrustedData = { state: nextState, scores };

  // Генерируем HTML для Frame
  let html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta property="fc:frame" content="vNext" />
        <meta property="fc:frame:image" content="/api/og?state=${nextState}" />
        <meta property="fc:frame:image:aspect_ratio" content="1:1" />
        <meta property="fc:frame:post_url" content="/frame" />
        <meta property="fc:frame:untrusted_data" content='${JSON.stringify(newUntrustedData)}' />
  `;

  if (nextState === 'start') {
    html += '<meta property="fc:frame:button:1" content="Начать тест! 🔥" />';
    html += '<meta property="fc:frame:button:1:action" content="post" />';
  } else if (nextState.startsWith('q')) {
    const qNum = parseInt(nextState[1]);
    const q = questions[qNum - 1];
    if (q) {
      q.answers.forEach((ans, i) => {
        html += `<meta property="fc:frame:button:${i+1}" content="${ans.text}" />`;
        html += `<meta property="fc:frame:button:${i+1}:action" content="post" />`;
      });
    }
  } else if (nextState.startsWith('result:')) {
    const resultId = nextState.split(':')[1];
    const result = results.find(r => r.id === resultId);
    if (result) {
      html += '<meta property="fc:frame:button:1" content="Поделиться результатом! 📣" />';
      html += '<meta property="fc:frame:button:1:action" content="post" />';
      html += '<meta property="fc:frame:button:2" content="Пройти ещё раз" />';
      html += '<meta property="fc:frame:button:2:action" content="post" />';
    }
  }

  html += '</head></html>';

  return new Response(html, { headers: { 'Content-Type': 'text/html' } });
}