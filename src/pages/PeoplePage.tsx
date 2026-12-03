import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import {
  AtSign,
  CalendarDays,
  Check,
  Flower2,
  Leaf,
  Loader2,
  Search,
  Sprout,
  Trees,
  UserRound,
  Users,
} from 'lucide-react'
import { getPublicUser, searchUsers, type PublicUser } from '../lib/auth'
import { loadPublicActivity, type PublicActivity } from '../lib/local/workspace'
import { useStore } from '../store/AppStore'
import { UserAvatar } from '../components/UserAvatar'
import { EmptyState, SectionHeading, TextInput } from '../components/ui'
import { cx } from '../lib/utils'

export function PeoplePage() {
  const { user } = useStore()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicUser[]>([])
  const [searching, setSearching] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selected, setSelected] = useState<PublicUser | null>(null)
  const [activity, setActivity] = useState<PublicActivity | null>(null)

  useEffect(() => {
    let live = true
    setSearching(true)
    void searchUsers(query, user?.id).then((people) => {
      if (!live) return
      setResults(people)
      setSearching(false)
    })
    return () => {
      live = false
    }
  }, [query, user?.id])

  useEffect(() => {
    if (!selectedId) {
      setSelected(null)
      setActivity(null)
      return
    }
    let live = true
    void (async () => {
      const [person, work] = await Promise.all([
        getPublicUser(selectedId),
        loadPublicActivity(selectedId),
      ])
      if (!live) return
      setSelected(person)
      setActivity(work)
    })()
    return () => {
      live = false
    }
  }, [selectedId])

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="font-display text-[26px] font-light tracking-tight text-white sm:text-[30px]">
          Gardeners
        </h1>
        <p className="mt-1 text-[12px] font-light text-mist-500">
          Search by username or name, then open a profile to see their garden and recent work.
        </p>
      </div>

      <label className="relative block">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mist-500"
        />
        <TextInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search gardeners…"
          autoComplete="off"
          spellCheck={false}
          className="!pl-9"
        />
      </label>

      <div className="grid gap-3 lg:grid-cols-[290px_minmax(0,1fr)]">
        <section className="glass rounded-2xl p-3">
          <SectionHeading
            title={query.trim() ? 'Results' : 'Every gardener'}
            subtitle={`${results.length} found`}
            icon={<Users size={12} />}
          />
          {searching ? (
            <p className="flex items-center gap-2 px-1 py-4 text-[11.5px] text-mist-500">
              <Loader2 size={13} className="animate-spin" /> Searching…
            </p>
          ) : results.length === 0 ? (
            <p className="px-1 py-4 text-[11.5px] font-light leading-relaxed text-mist-500">
              No one matches that search yet. Other accounts created on this device will appear here.
            </p>
          ) : (
            <ul className="space-y-1">
              {results.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(person.id)}
                    className={cx(
                      'flex w-full items-center gap-2.5 rounded-xl border px-2 py-2 text-left transition',
                      selectedId === person.id
                        ? 'border-[rgba(var(--accent-rgb)/0.45)] bg-[rgba(var(--accent-rgb)/0.13)]'
                        : 'border-transparent hover:border-white/10 hover:bg-white/[0.04]',
                    )}
                  >
                    <UserAvatar src={person.avatar} name={person.displayName || person.username} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] text-mist-100">
                        {person.displayName || person.username}
                      </span>
                      <span className="block truncate text-[10.5px] text-mist-500">@{person.username}</span>
                    </span>
                    <Search size={12} className="shrink-0 text-mist-600" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass rounded-2xl p-4">
          {!selectedId ? (
            <EmptyState
              icon={<UserRound size={20} />}
              title="Choose a gardener"
              description="Pick someone from the list to see their profile picture, bio and the garden they have grown."
            />
          ) : !selected ? (
            <p className="flex items-center gap-2 py-6 text-[11.5px] text-mist-500">
              <Loader2 size={13} className="animate-spin" /> Opening profile…
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start gap-4">
                <UserAvatar src={selected.avatar} name={selected.displayName || selected.username} size={78} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-display text-[21px] font-light text-white">
                    {selected.displayName || selected.username}
                  </h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-mist-500">
                    <span className="inline-flex items-center gap-1">
                      <AtSign size={11} /> {selected.username}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={11} /> joined{' '}
                      {format(parseISO(selected.createdAt), 'd MMM yyyy')}
                    </span>
                  </p>
                  <p className="mt-2 max-w-lg text-[12px] font-light leading-relaxed text-mist-400">
                    {selected.bio || 'This gardener has not written a bio yet.'}
                  </p>
                </div>
              </div>

              {activity && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Tasks', value: activity.taskCount, icon: <Flower2 size={10} /> },
                      { label: 'Completed', value: activity.completedCount, icon: <Check size={10} /> },
                      { label: 'Trees', value: activity.treeCount, icon: <Trees size={10} /> },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-white/7 bg-white/[0.02] px-3 py-2.5"
                      >
                        <p className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.14em] text-mist-500">
                          {stat.icon}
                          {stat.label}
                        </p>
                        <p className="mt-1 font-display text-[19px] font-light text-white">{stat.value}</p>
                      </div>
                    ))}
                  </div>

                  {activity.categories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activity.categories.map((name) => (
                        <span
                          key={name}
                          className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10.5px] text-mist-400"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="border-t border-white/8 pt-3">
                    <SectionHeading
                      title="Recently grown"
                      subtitle="Tasks they finished in their garden"
                      icon={<Sprout size={12} />}
                    />
                    {activity.recent.length === 0 ? (
                      <p className="py-2 text-[11.5px] font-light text-mist-500">
                        Nothing planted yet — their garden is still quiet.
                      </p>
                    ) : (
                      <ul className="divide-y divide-white/7">
                        {activity.recent.map((item) => (
                          <li key={item.id} className="flex items-center gap-2.5 py-2">
                            <Leaf size={12} className="shrink-0 text-[rgb(var(--accent-rgb))]" />
                            <span className="min-w-0 flex-1 truncate text-[12.5px] text-mist-200">
                              {item.title}
                            </span>
                            <span className="shrink-0 text-[10px] text-mist-600">
                              {format(parseISO(item.completedAt), 'd MMM')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
