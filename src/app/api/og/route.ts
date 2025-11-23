import { ImageResponse } from '@vercel/og';
import { NextRequest } from 'next/server';
import { questions } from '@/lib/questions';
import { results } from '@/lib/results';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const state = searchParams.get('state') || 'start';

  let title = 'Какой ты мемкоин на Farcaster 2025?';
  let subtitle = 'Нажми "Начать тест" 👇';
  let emoji = '🧠';

  if (state.startsWith('q')) {
    const qNum = parseInt(state[1]);
    const q = questions[qNum - 1];
    title = q?.question || 'Вопрос';
    subtitle = `Выбери вариант ${qNum}/5`;
    emoji = '❓';
  } else if (state.startsWith('result:')) {
    const resultId = state.split(':')[1];
    const res = results.find(r => r.id === resultId);
    title = `${res?.emoji} ${res?.title}`;
    subtitle = res?.desc || 'Твой результат!';
    emoji = res?.emoji || '🎉';
  }

  return new ImageResponse(
    (
      <div
        style={{
          fontFamily: '"Comic Sans MS", cursive',
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #ff006e 0%, #8338ec 100%)',
          color: 'white',
          textAlign: 'center',
          padding: '40px',
        }}
      >
        <div style={{ fontSize: '80px', marginBottom: '20px' }}>{emoji}</div>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>{title}</div>
        <div style={{ fontSize: '32px', opacity: 0.9 }}>{subtitle}</div>
        <div style={{ position: 'absolute', bottom: '40px', fontSize: '24px' }}>@yourusername.warp</div>
      </div>
    ),
    {
      width: 600,
      height: 600,
    }
  );
}
