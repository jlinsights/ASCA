/**
 * @jest-environment node
 */
import { renderToStaticMarkup } from 'react-dom/server'
import BlogPostPage, { generateMetadata, generateStaticParams } from '../page'
import { articleBodyHtml, localPosts } from '@/lib/blog/local-posts'

jest.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))
jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
jest.mock('@/contexts/language-context', () => {
  const { translations } = jest.requireActual('@/lib/i18n/translations')
  return {
    useLanguage: () => ({ language: 'en', t: (key: string) => translations.en[key] || key }),
  }
})

const post = localPosts[0]!
const params = (slug: string) => ({ params: Promise.resolve({ slug }) })

describe('/blog/[slug]', () => {
  test('모든 로컬 글을 정적으로 만든다', async () => {
    const result = await generateStaticParams()
    expect(result).toEqual(localPosts.map(p => ({ slug: p.id })))
  })

  test('글마다 canonical·article 메타데이터를 단다', async () => {
    const meta = await generateMetadata(params(post.id))
    expect(meta.alternates?.canonical).toBe(`/blog/${post.id}`)
    expect(meta.openGraph).toMatchObject({ type: 'article', url: `/blog/${post.id}` })
    expect(String(meta.title)).toContain(post.title)
  })

  test('제목·본문을 서버에서 렌더한다', async () => {
    const html = renderToStaticMarkup(await BlogPostPage(params(post.id)))
    expect(html).toContain(post.title)
    expect(html).toContain('href="/blog"')
    expect(html).toContain(articleBodyHtml(post).slice(0, 40))
  })

  test('페이지의 h1 은 글 제목 하나다 (본문 h1 은 h2 로 낮춘다)', async () => {
    for (const p of localPosts) {
      const html = renderToStaticMarkup(await BlogPostPage(params(p.id)))
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    }
  })

  test('없는 글은 404', async () => {
    await expect(BlogPostPage(params('no-such-post'))).rejects.toThrow('NEXT_NOT_FOUND')
    await expect(generateMetadata(params('no-such-post'))).resolves.toEqual({})
  })

  // 회귀: UTC 서버(Vercel)에서 KST 자정 글이 하루 전 날짜로 찍혀 목록(Asia/Seoul)과 어긋났다
  // 런타임에 process.env.TZ 를 바꿔도 Intl 기본 시간대는 그대로라, 포맷 옵션을 직접 본다
  test('발행일은 서버 시간대와 상관없이 서울 날짜로', async () => {
    const spy = jest.spyOn(Date.prototype, 'toLocaleDateString')
    try {
      const html = renderToStaticMarkup(
        await BlogPostPage(params('hanji-unesco-intangible-heritage-and-calligraphy'))
      )
      expect(spy).toHaveBeenCalledWith('ko-KR', expect.objectContaining({ timeZone: 'Asia/Seoul' }))
      expect(html).toContain('2026년 12월 3일')
    } finally {
      spy.mockRestore()
    }
  })

  // 회귀: 글 위 돌아가기 링크가 언어와 상관없이 '블로그' 로 찍혔다
  test('돌아가기 링크는 고른 언어로', async () => {
    const html = renderToStaticMarkup(await BlogPostPage(params(post.id)))
    expect(html).toMatch(/href="\/blog"[^>]*>.*Blog<\/a>/)
  })
})
