import { Newspaper } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Composer } from '../components/Composer'
import { PostCard } from '../components/PostCard'
import { Card, Empty, Spinner } from '../components/ui'
import { useFeed } from '../lib/queries'

export function PostList({ userId, emptyTitle, emptyBody }: { userId?: string; emptyTitle: string; emptyBody: string }) {
  const feed = useFeed(userId)
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [feed])

  if (feed.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[0, 1].map((key) => (
          <Card key={key} className="animate-pulse p-5">
            <div className="flex gap-3">
              <div className="size-10 rounded-full bg-sunken" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-3 w-32 rounded bg-sunken" />
                <div className="h-3 w-20 rounded bg-sunken" />
              </div>
            </div>
            <div className="mt-5 space-y-2">
              <div className="h-3 rounded bg-sunken" />
              <div className="h-3 w-4/5 rounded bg-sunken" />
            </div>
          </Card>
        ))}
      </div>
    )
  }

  const posts = feed.data?.pages.flatMap((page) => page.docs) ?? []

  if (posts.length === 0) {
    return (
      <Card>
        <Empty icon={<Newspaper className="size-5" />} title={emptyTitle} body={emptyBody} />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
      <div ref={sentinel} className="flex justify-center py-4">
        {feed.isFetchingNextPage ? <Spinner /> : !feed.hasNextPage && <span className="text-sm text-faint">You're all caught up</span>}
      </div>
    </div>
  )
}

export function Feed() {
  return (
    <div className="mx-auto flex max-w-[620px] flex-col gap-4 px-3 py-4 sm:px-0 lg:py-6">
      <h1 className="hidden px-1 font-display text-2xl font-semibold tracking-tight lg:block">Home</h1>
      <Composer />
      <PostList emptyTitle="Your feed is quiet" emptyBody="Add a few friends or share your first post to get things going." />
    </div>
  )
}
