'use client'

/** 틀까지 그리지 못했을 때 나오는 마지막 화면. 다른 파일에 기대지 않는다. */
export default function Stopped({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, padding: '64px 20px', color: '#fff4d6', background: '#1d4a3a', font: '400 17px/1.6 sans-serif', textAlign: 'center' }}>
        <title>먹자판: 화면을 펴지 못했습니다</title>
        <h1 style={{ fontSize: 28 }}>화면을 펴지 못했습니다</h1>
        <p>잠시 뒤에 다시 열어 주세요. 두던 판은 이 휴대폰에 남아 있습니다.</p>
        <button
          type="button"
          onClick={retry}
          style={{
            height: 56,
            marginTop: 12,
            padding: '0 28px',
            color: '#fff8e4',
            background: '#c3311e',
            border: '2.5px solid #2b1d14',
            font: '600 19px sans-serif',
          }}
        >
          다시 펴기
        </button>
      </body>
    </html>
  )
}
