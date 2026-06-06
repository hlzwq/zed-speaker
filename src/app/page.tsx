import Link from 'next/link'

export default function HomePage() {
  return (
    <main style={{ padding: '40px', fontFamily: 'Arial, Helvetica, sans-serif' }}>
      <h1 style={{ marginBottom: '12px' }}>参赛队展示</h1>
      <p style={{ marginBottom: '20px' }}>活动现场英文产品展示即时评分与中文播报助手。</p>
      <Link href="/event" style={{ color: '#2563eb', fontWeight: 600 }}>
        进入活动控制台
      </Link>
    </main>
  )
}
