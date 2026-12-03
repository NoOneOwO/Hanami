import { useEffect, useState } from 'react'
import { formatDistanceToNow, parseISO } from 'date-fns'
import {
  Crown,
  LogOut,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Send,
  Shield,
  Swords,
  Trash2,
  TreePine,
  Trophy,
  UserMinus,
  Users,
  X,
} from 'lucide-react'
import { listUsers, type PublicUser } from '../../lib/auth'
import {
  FACTION_COLORS,
  FACTION_EMBLEMS,
  cancelInvite,
  deleteWallPost,
  disbandFaction,
  factionOf,
  factionRankings,
  inviteMember,
  leaveFaction,
  postToWall,
  removeMember,
  transferLeadership,
  updateFaction,
  type Faction,
  type FactionInput,
  type FactionSummary,
} from '../../lib/social'
import { useStore } from '../../store/AppStore'
import {
  Button,
  EmptyState,
  LabeledField,
  SectionHeading,
  TextArea,
  TextInput,
  Toggle,
} from '../ui'
import { UserAvatar } from '../UserAvatar'
import { RankBadge, ScoreMeter, StreakFlame, TierChip, FactionEmblem, emblemIcon } from './shared'
import { MemberDetail } from './MemberDetail'
import { tierFor } from '../../lib/score'
import { cx } from '../../lib/utils'

type Panel = 'none' | 'invite' | 'edit'

export function FactionHall({ refreshKey, onChanged }: { refreshKey: number; onChanged: () => void }) {
  const { user, pushToast } = useStore()
  const [faction, setFaction] = useState<Faction | null>(null)
  const [summary, setSummary] = useState<FactionSummary | null>(null)
  const [rivals, setRivals] = useState<FactionSummary[]>([])
  const [people, setPeople] = useState<PublicUser[]>([])
  const [panel, setPanel] = useState<Panel>('none')
  const [selectedMember, setSelectedMember] = useState<{ userId: string; rank: number } | null>(null)
  const [post, setPost] = useState('')
  const [inviteQuery, setInviteQuery] = useState('')
  const [draft, setDraft] = useState<FactionInput | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    let live = true
    setLoading(true)
    void (async () => {
      const own = await factionOf(user.id)
      const [summaries, users] = await Promise.all([factionRankings(), listUsers()])
      if (!live) return
      setFaction(own)
      setPeople(users)
      const mineSummary = own ? summaries.find((row) => row.faction.id === own.id) ?? null : null
      setSummary(mineSummary)
      setRivals(summaries.filter((row) => row.faction.id !== own?.id).slice(0, 3))
      setLoading(false)
      if (own) {
        setDraft({
          name: own.name,
          tag: own.tag,
          emblem: own.emblem,
          color: own.color,
          motto: own.motto,
          open: own.open,
        })
      }
    })()
    return () => {
      live = false
    }
  }, [user, refreshKey])

  const act = async (action: () => Promise<unknown>, message: string) => {
    setError('')
    try {
      await action()
      pushToast(message, 'The hall has been updated.', 'success')
      onChanged()
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Something went wrong.'
      setError(text)
      pushToast('That did not work', text, 'warning')
    }
  }

  if (loading) {
    return <div className="glass rounded-2xl p-6 text-center text-[12px] text-mist-500">Opening the hall…</div>
  }

  if (!faction || !summary || !user) {
    return (
      <EmptyState
        icon={<Swords size={20} />}
        title="No faction yet"
        description="Found a faction or accept an invite, and your private hall appears here."
      />
    )
  }

  const isOwner = faction.ownerId === user.id
  const power = summary.power
  const rivalsAbove = rivals.filter((row) => row.power > power).slice(-1)[0] ?? null
  const target = rivalsAbove ?? rivals[0] ?? null
  const memberNames = new Map(people.map((person) => [person.id, person]))
  const pending = faction.invites
    .map((id) => memberNames.get(id))
    .filter((person): person is PublicUser => Boolean(person))
  const candidates = people.filter(
    (person) =>
      !faction.memberIds.includes(person.id) &&
      !faction.invites.includes(person.id) &&
      (!inviteQuery.trim() ||
        person.username.toLowerCase().includes(inviteQuery.trim().toLowerCase()) ||
        person.displayName.toLowerCase().includes(inviteQuery.trim().toLowerCase())),
  )
  const selected = selectedMember
    ? summary.members.find((member) => member.user.id === selectedMember.userId) ?? null
    : null

  return (
    <div className="space-y-3">
      {/* Banner */}
      <section className="glass relative overflow-hidden rounded-2xl p-4">
        <div
          className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full"
          style={{ background: `radial-gradient(circle, ${faction.color}40, transparent 70%)` }}
        />
        <div className="relative flex flex-wrap items-start gap-3">
          <FactionEmblem
            emblem={faction.emblem}
            color={faction.color}
            size={64}
            className="shadow-[0_16px_36px_-24px_rgba(120,80,90,0.9)]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="font-display text-[22px] font-light leading-tight text-white">{faction.name}</h2>
              <span
                className="rounded-full border px-1.5 py-0.5 text-[9.5px] font-medium"
                style={{ borderColor: `${faction.color}55`, color: faction.color }}
              >
                {faction.tag}
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9.5px] text-mist-400">
                {faction.open ? 'open' : 'invite-only'}
              </span>
            </div>
            <p className="mt-0.5 text-[11.5px] font-light italic text-mist-400">
              “{faction.motto || 'No motto yet.'}”
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-mist-500">
              <span className="inline-flex items-center gap-1">
                <Users size={10} /> {faction.memberIds.length} member
                {faction.memberIds.length === 1 ? '' : 's'}
              </span>
              <span className="h-1 w-1 rounded-full bg-mist-600" />
              <span className="inline-flex items-center gap-1">
                <Trophy size={10} /> crew rank #{summary.rank}
              </span>
              <span className="h-1 w-1 rounded-full bg-mist-600" />
              <span>+{summary.weekly.toLocaleString()} this week</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {isOwner && (
              <>
                <Button
                  size="sm"
                  variant={panel === 'invite' ? 'primary' : 'soft'}
                  icon={<Mail size={12} />}
                  onClick={() => setPanel(panel === 'invite' ? 'none' : 'invite')}
                >
                  Invite
                </Button>
                <Button
                  size="sm"
                  variant={panel === 'edit' ? 'primary' : 'ghost'}
                  icon={<Pencil size={12} />}
                  onClick={() => setPanel(panel === 'edit' ? 'none' : 'edit')}
                >
                  Edit
                </Button>
              </>
            )}
            <Button
              size="sm"
              variant="ghost"
              icon={<LogOut size={12} />}
              onClick={() => {
                if (isOwner && faction.memberIds.length > 1) {
                  pushToast('Hand over first', 'Choose a new leader from the roster before leaving.', 'warning')
                  return
                }
                if (!window.confirm(isOwner ? 'Disband this faction for good?' : `Leave ${faction.name}?`)) return
                void act(() => leaveFaction(user.id), isOwner ? 'Faction disbanded' : 'You left the faction')
              }}
            >
              {isOwner ? 'Disband' : 'Leave'}
            </Button>
          </div>
        </div>

        <div className="relative mt-3 grid grid-cols-3 gap-2">
          {[
            { label: 'Crew power', value: power.toLocaleString() },
            { label: 'Top member', value: summary.members[0]?.breakdown.total.toLocaleString() ?? '0' },
            { label: 'Weekly gain', value: `+${summary.weekly.toLocaleString()}` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/7 bg-white/[0.02] px-2.5 py-2">
              <p className="text-[9px] uppercase tracking-[0.14em] text-mist-500">{stat.label}</p>
              <p className="mt-0.5 font-display text-[16px] font-light text-white">{stat.value}</p>
            </div>
          ))}
        </div>

        {target && (
          <div className="relative mt-2 rounded-xl border border-white/8 bg-white/[0.03] px-2.5 py-2">
            <p className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-mist-400">
              <Swords size={11} className="text-[rgb(var(--accent-rgb))]" />
              {rivalsAbove ? (
                <>
                  <span className="text-mist-200">{rivalsAbove.faction.name}</span> is{' '}
                  <span className="text-[rgb(var(--accent-rgb))]">
                    {(rivalsAbove.power - power).toLocaleString()} power
                  </span>{' '}
                  ahead of you.
                </>
              ) : (
                <>
                  You lead the crews. <span className="text-mist-200">{target.faction.name}</span> is next
                  in line.
                </>
              )}
            </p>
            <div className="mt-1.5">
              <ScoreMeter
                value={power}
                max={Math.max(rivalsAbove?.power ?? power, target.power, 1)}
                color={faction.color}
                height={4}
              />
            </div>
          </div>
        )}
      </section>

      {error && (
        <p className="rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-2 text-[11.5px] text-rose-300">
          {error}
        </p>
      )}

      {/* Invite panel */}
      {panel === 'invite' && isOwner && (
        <section className="glass rounded-2xl p-3.5">
          <SectionHeading
            title="Recruit gardeners"
            subtitle="Anyone with an account on this device can be invited"
            icon={<Mail size={12} />}
          />
          <label className="relative mb-2 block">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-mist-500" />
            <TextInput
              value={inviteQuery}
              onChange={(event) => setInviteQuery(event.target.value)}
              placeholder="Search by name or username…"
              className="!pl-8"
            />
          </label>
          {candidates.length === 0 ? (
            <p className="py-1 text-[11.5px] text-mist-500">No one left to invite here.</p>
          ) : (
            <ul className="max-h-56 space-y-1 overflow-y-auto pr-1">
              {candidates.map((person) => (
                <li key={person.id} className="flex items-center gap-2 rounded-lg px-1 py-1">
                  <UserAvatar src={person.avatar} name={person.displayName || person.username} size={26} />
                  <span className="min-w-0 flex-1 truncate text-[11.5px] text-mist-200">
                    {person.displayName || person.username}{' '}
                    <span className="text-[10px] text-mist-500">@{person.username}</span>
                  </span>
                  <Button
                    size="sm"
                    variant="soft"
                    icon={<Plus size={11} />}
                    onClick={() =>
                      void act(
                        () => inviteMember(user.id, faction.id, person.id),
                        `${person.displayName || person.username} was invited`,
                      )
                    }
                  >
                    Invite
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {pending.length > 0 && (
            <div className="mt-3 border-t border-white/8 pt-2.5">
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-mist-500">
                pending invitations
              </p>
              <ul className="space-y-1">
                {pending.map((person) => (
                  <li key={person.id} className="flex items-center gap-2 text-[11.5px] text-mist-400">
                    <UserAvatar src={person.avatar} name={person.displayName || person.username} size={22} />
                    <span className="min-w-0 flex-1 truncate">{person.displayName || person.username}</span>
                    <button
                      onClick={() =>
                        void act(
                          () => cancelInvite(user.id, faction.id, person.id),
                          'Invitation withdrawn',
                        )
                      }
                      className="inline-flex items-center gap-1 text-[10px] text-mist-500 hover:text-rose-300"
                    >
                      <X size={10} /> cancel
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Edit panel */}
      {panel === 'edit' && isOwner && draft && (
        <section className="glass rounded-2xl p-3.5">
          <SectionHeading title="Faction settings" subtitle="Name, emblem, colour and rules" icon={<Pencil size={12} />} />
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px]">
              <LabeledField label="Name">
                <TextInput
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  maxLength={32}
                />
              </LabeledField>
              <LabeledField label="Tag">
                <TextInput
                  value={draft.tag}
                  onChange={(event) => setDraft({ ...draft, tag: event.target.value.toUpperCase().slice(0, 5) })}
                  maxLength={5}
                />
              </LabeledField>
            </div>
            <LabeledField label="Motto" hint={`${draft.motto.length}/90`}>
              <TextArea
                value={draft.motto}
                onChange={(event) => setDraft({ ...draft, motto: event.target.value.slice(0, 90) })}
                rows={2}
              />
            </LabeledField>
            <div>
              <p className="mb-1.5 text-[11px] uppercase tracking-[0.16em] text-mist-400">Emblem</p>
              <div className="flex flex-wrap gap-1.5">
                {FACTION_EMBLEMS.map((emblem) => {
                  const Icon = emblemIcon(emblem)
                  return (
                    <button
                      key={emblem}
                      onClick={() => setDraft({ ...draft, emblem })}
                      aria-label={`Emblem ${emblem}`}
                      aria-pressed={draft.emblem === emblem}
                      className={cx(
                        'press flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
                        draft.emblem === emblem
                          ? 'border-[rgba(var(--accent-rgb)/0.6)] bg-[rgba(var(--accent-rgb)/0.16)] text-[rgb(var(--accent-rgb))]'
                          : 'border-white/8 text-mist-400 hover:border-white/20 hover:text-mist-100',
                      )}
                    >
                      <Icon size={15} strokeWidth={1.7} />
                    </button>
                  )
                })}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[11px] uppercase tracking-[0.16em] text-mist-400">Colour</p>
              <div className="flex flex-wrap gap-1.5">
                {FACTION_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setDraft({ ...draft, color })}
                    className={cx('h-6 w-6 rounded-full', draft.color === color ? 'ring-2 ring-white/80' : '')}
                    style={{ backgroundColor: color }}
                    aria-label={`Colour ${color}`}
                  />
                ))}
              </div>
            </div>
            <Toggle
              checked={draft.open}
              onChange={(open) => setDraft({ ...draft, open })}
              label="Open recruitment"
              description="Let anyone join without an invite."
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="primary"
                onClick={() => void act(() => updateFaction(user.id, faction.id, draft), 'Faction updated')}
              >
                Save changes
              </Button>
              <Button
                size="sm"
                variant="danger"
                icon={<Trash2 size={12} />}
                onClick={() => {
                  if (!window.confirm(`Disband ${faction.name}? This removes the hall for everyone.`)) return
                  void act(() => disbandFaction(user.id, faction.id), 'Faction disbanded')
                }}
              >
                Disband
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Inner leaderboard */}
      <section className="glass overflow-hidden rounded-2xl">
        <div className="flex items-center gap-2 border-b border-white/8 px-3.5 py-2.5">
          <Trophy size={12} className="text-[rgb(var(--accent-rgb))]" />
          <p className="text-[10px] uppercase tracking-[0.18em] text-mist-500">inner standings</p>
          <span className="ml-auto text-[10px] text-mist-600">tap a member for their full dossier</span>
        </div>
        <ul className="stagger-rows divide-y divide-white/6">
          {summary.members.map((member, index) => {
            const tier = tierFor(member.breakdown.total)
            const owner = faction.ownerId === member.user.id
            return (
              <li key={member.user.id}>
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <RankBadge rank={index + 1} size={26} />
                  <button
                    onClick={() => setSelectedMember({ userId: member.user.id, rank: index + 1 })}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <UserAvatar
                      src={member.user.avatar}
                      name={member.user.displayName || member.user.username}
                      size={30}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[12.5px] text-mist-100">
                          {member.user.displayName || member.user.username}
                        </span>
                        {owner && <Crown size={10} className="shrink-0 text-[#b58f43]" />}
                        {member.user.id === user.id && (
                          <span className="rounded-full bg-[rgba(var(--accent-rgb)/0.2)] px-1.5 text-[9px] text-[rgb(var(--accent-rgb))]">
                            you
                          </span>
                        )}
                        <StreakFlame days={member.breakdown.streak} />
                      </span>
                      <span className="mt-1 flex items-center gap-1.5">
                        <ScoreMeter
                          value={member.breakdown.total}
                          max={Math.max(summary.members[0]?.breakdown.total ?? 1, 1)}
                          color={faction.color}
                          height={3}
                        />
                        <span className="shrink-0">
                          <TierChip name={tier.tier.name} color={tier.tier.color} />
                        </span>
                      </span>
                    </span>
                    <span className="hidden w-12 shrink-0 items-center justify-end gap-1 text-[10px] text-mist-500 sm:flex">
                      <TreePine size={10} strokeWidth={1.8} /> {member.breakdown.trees}
                    </span>
                    <span className="w-14 shrink-0 text-right font-display text-[14px] font-light text-white">
                      {member.breakdown.total.toLocaleString()}
                    </span>
                  </button>
                  {isOwner && member.user.id !== user.id && (
                    <span className="flex shrink-0 gap-1">
                      <button
                        onClick={() => {
                          if (!window.confirm(`Make ${member.user.displayName || member.user.username} the leader?`)) return
                          void act(
                            () => transferLeadership(user.id, faction.id, member.user.id),
                            'Leadership transferred',
                          )
                        }}
                        title="Make leader"
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-white/8 text-mist-500 transition hover:text-[#b58f43]"
                      >
                        <Shield size={11} />
                      </button>
                      <button
                        onClick={() => {
                          if (!window.confirm(`Remove ${member.user.displayName || member.user.username}?`)) return
                          void act(
                            () => removeMember(user.id, faction.id, member.user.id),
                            'Member removed',
                          )
                        }}
                        title="Remove member"
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-white/8 text-mist-500 transition hover:text-rose-300"
                      >
                        <UserMinus size={11} />
                      </button>
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Wall */}
      <section className="glass rounded-2xl p-3.5">
        <SectionHeading
          title="Faction wall"
          subtitle="Short notes, pep talks and bragging rights"
          icon={<MessageSquare size={12} />}
        />
        <div className="flex items-start gap-2">
          <TextInput
            value={post}
            onChange={(event) => setPost(event.target.value.slice(0, 280))}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && post.trim()) {
                void act(() => postToWall(user.id, faction.id, post), 'Posted to the wall')
                setPost('')
              }
            }}
            placeholder="Say something to the crew…"
          />
          <Button
            variant="primary"
            size="sm"
            icon={<Send size={12} />}
            disabled={!post.trim()}
            onClick={() => {
              void act(() => postToWall(user.id, faction.id, post), 'Posted to the wall')
              setPost('')
            }}
          >
            Post
          </Button>
        </div>
        {faction.wall.length === 0 ? (
          <p className="mt-2 text-[11px] font-light text-mist-500">
            Nothing here yet. Be the first to write on the wall.
          </p>
        ) : (
          <ul className="stagger-rows mt-2 space-y-1.5">
            {[...faction.wall].reverse().slice(0, 20).map((entry) => {
              const author = memberNames.get(entry.authorId)
              const canDelete = entry.authorId === user.id || isOwner
              return (
                <li key={entry.id} className="flex items-start gap-2 rounded-xl border border-white/7 bg-white/[0.02] px-2.5 py-2">
                  <UserAvatar
                    src={author?.avatar}
                    name={author?.displayName || author?.username || '?'}
                    size={24}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[10.5px] text-mist-400">
                      <span className="text-mist-200">{author?.displayName || author?.username || 'Someone'}</span>
                      <span className="text-mist-600">
                        {formatDistanceToNow(parseISO(entry.createdAt), { addSuffix: true })}
                      </span>
                    </p>
                    <p className="text-[11.5px] leading-relaxed text-mist-300">{entry.text}</p>
                  </div>
                  {canDelete && (
                    <button
                      onClick={() => void act(() => deleteWallPost(user.id, faction.id, entry.id), 'Post removed')}
                      className="mt-0.5 text-mist-600 transition hover:text-rose-300"
                      aria-label="Delete post"
                    >
                      <X size={11} />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {selected && (
        <MemberDetail
          standing={selected}
          role={faction.ownerId === selected.user.id ? 'Leader' : 'Member'}
          onClose={() => setSelectedMember(null)}
        />
      )}
    </div>
  )
}
