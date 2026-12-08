import clsx from 'clsx'
import { Newspaper, RotateCw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Composer } from '../components/Composer'
import { PostCard } from '../components/PostCard'
import { Card, Empty, IconButton, Skeleton, Spinner } from '../components/ui'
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
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading posts">
        {[0, 1, 2].map((key) => (
          <Card key={key} className="p-5">
            <div className="flex gap-3">
              <Skeleton className="size-11 rounded-full" />
              <div className="flex-1 space-y-2.5 pt-1.5">
                <Skeleton className="h-3 w-36" />
                <Skeleton className="h-2.5 w-24" />
              </div>
            </div>
            <div className="mt-5 space-y-2.5">
              <Skeleton className="h-3" />
              <Skeleton className="h-3 w-11/12" />
              <Skeleton className="h-3 w-3/5" />
            </div>
            {key === 0 && <Skeleton className="mt-4 h-56 rounded-2xl" />}
          </Card>
        ))}
      </div>
    )
  }

  if (feed.isError) {
    return (
      <Card>
        <Empty
          icon={<RotateCw className="size-5" />}
          title="Couldn't load posts"
          body="Check your connection and try again."
          action={
            <button onClick={() => void feed.refetch()} className="text-sm font-semibold text-accent hover:underline">
              Try again
            </button>
          }
        />
      </Card>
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
  const feed = useFeed()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="flex flex-col gap-4 px-3 pb-4 sm:px-0">
      <header className="sticky top-0 z-20 -mx-3 hidden items-center justify-between bg-paper/85 px-4 pb-3 pt-7 backdrop-blur-xl sm:mx-0 sm:px-1 md:flex">
        <div>
          <h1 className="font-display text-[28px] leading-tight tracking-[-0.03em]">Home</h1>
          <p className="text-sm text-muted">{greeting} — here’s what your people are sharing.</p>
        </div>
        <IconButton label="Refresh feed" onClick={() => void feed.refetch()} disabled={feed.isFetching}>
          <RotateCw className={clsx('size-[18px]', feed.isRefetching && 'animate-spin')} />
        </IconButton>
      </header>
      <div className="pt-3 md:pt-0">
        <Composer />
      </div>
      <PostList emptyTitle="Your feed is quiet" emptyBody="Add a few friends or share your first post to get things going." />
    </div>
  )
}
