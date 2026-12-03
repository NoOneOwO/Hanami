import { useEffect, useState } from 'react'
import { Crown, Mail, Plus, Swords, Trophy, Users, X } from 'lucide-react'
import {
  FACTION_COLORS,
  FACTION_EMBLEMS,
  acceptInvite,
  createFaction,
  declineInvite,
  factionOf,
  factionRankings,
  invitesFor,
  joinFaction,
  type Faction,
  type FactionInput,
  type FactionSummary,
} from '../../lib/social'
import { useStore } from '../../store/AppStore'
import {
  Button,
  EmptyState,
  LabeledField,
  Modal,
  SectionHeading,
  TextArea,
  TextInput,
  Toggle,
} from '../ui'
import { UserAvatar } from '../UserAvatar'
import { RankBadge, ScoreMeter, FactionEmblem, emblemIcon } from './shared'
import { cx } from '../../lib/utils'

const EMPTY_DRAFT: FactionInput = {
  name: '',
  tag: '',
  emblem: 'blossom',
  color: FACTION_COLORS[0],
  motto: '',
  open: true,
}

export function FactionHub({
  refreshKey,
  onChanged,
  onOpenHall,
}: {
  refreshKey: number
  onChanged: () => void
  onOpenHall: () => void
}) {
  const { user, pushToast } = useStore()
  const [rankings, setRankings] = useState<FactionSummary[]>([])
  const [mine, setMine] = useState<Faction | null>(null)
  const [invites, setInvites] = useState<Faction[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [draft, setDraft] = useState<FactionInput>(EMPTY_DRAFT)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<FactionSummary | null>(null)

  useEffect(() => {
    if (!user) return
    let live = true
    setLoading(true)
    void (async () => {
      const [summaries, own, invited] = await Promise.all([
        factionRankings(),
        factionOf(user.id),
        invitesFor(user.id),
      ])
      if (!live) return
      setRankings(summaries)
      setMine(own)
      setInvites(invited)
      setLoading(false)
    })()
    return () => {
      live = false
    }
  }, [user, refreshKey])

  const handle = async (action: () => Promise<unknown>, message: string) => {
    setError('')
    try {
      await action()
      pushToast(message, 'The arena has been updated.', 'success')
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  const submitCreate = async () => {
    if (!user) return
    setError('')
    try {
      await createFaction(user.id, draft)
      pushToast('Faction founded', `${draft.name} now has its own hall.`, 'success')
      setDraft(EMPTY_DRAFT)
      setShowCreate(false)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create that faction.')
    }
  }

  return (
    <div className="space-y-3">
      {invites.length > 0 && (
        <section className="rounded-2xl border border-[rgba(198,160,92,0.4)] bg-[linear-gradient(120deg,rgba(255,246,226,0.9),rgba(255,255,255,0.5))] p-3">
          <p className="mb-2 flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.18em] text-[#a17c3d]">
            <Mail size={12} /> invitations for you
          </p>
          <ul className="space-y-1.5">
            {invites.map((faction) => (
              <li
                key={faction.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-[rgba(146,112,104,0.18)] bg-[rgba(255,253,250,0.62)] px-2.5 py-2"
              >
                <FactionEmblem emblem={faction.emblem} color={faction.color} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] text-mist-100">
                    {faction.name}{' '}
                    <span className="text-[10px] text-mist-500">[{faction.tag}]</span>
                  </p>
                  <p className="truncate text-[10.5px] text-mist-500">
                    {faction.memberIds.length} member{faction.memberIds.length === 1 ? '' : 's'} · {faction.motto || 'no motto'}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => void handle(() => acceptInvite(user!.id, faction.id), `You joined ${faction.name}`)}
                >
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handle(() => declineInvite(user!.id, faction.id), 'Invitation declined')}
                >
                  Decline
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {mine ? (
        <section className="glass relative overflow-hidden rounded-2xl p-4">
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full"
            style={{ background: `radial-gradient(circle, ${mine.color}33, transparent 70%)` }}
          />
          <div className="relative flex flex-wrap items-center gap-3">
            <FactionEmblem emblem={mine.emblem} color={mine.color} size={56} />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.18em] text-mist-500">your faction</p>
              <p className="font-display text-[20px] font-light text-white">
                {mine.name} <span className="text-[11px] text-mist-500">[{mine.tag}]</span>
              </p>
              <p className="truncate text-[11px] text-mist-500">{mine.motto || 'No motto yet.'}</p>
            </div>
            <Button size="sm" variant="primary" icon={<Swords size={13} />} onClick={onOpenHall}>
              Enter hall
            </Button>
          </div>
        </section>
      ) : (
        <section className="glass relative overflow-hidden rounded-2xl p-4 sm:p-5">
          <div className="pointer-events-none absolute inset-x-0 -top-24 h-48 bg-[radial-gradient(ellipse_at_center,rgba(217,143,164,0.22),transparent_70%)]" />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-md">
              <p className="text-[10px] uppercase tracking-[0.22em] text-mist-500">build a crew</p>
              <h3 className="mt-1 font-display text-[21px] font-light text-white">
                Found your own faction
              </h3>
              <p className="mt-1 text-[11.5px] font-light leading-relaxed text-mist-500">
                Gather friends under one emblem, pool your forests into a power score and fight for
                the top of the crew rankings. Every member gets a private hall and its own standings.
              </p>
            </div>
            <Button
              variant={showCreate ? 'ghost' : 'primary'}
              size="sm"
              icon={showCreate ? <X size={13} /> : <Plus size={13} />}
              onClick={() => {
                setShowCreate((value) => !value)
                setError('')
              }}
            >
              {showCreate ? 'Cancel' : 'Create faction'}
            </Button>
          </div>

          {showCreate && (
            <div className="relative mt-4 space-y-3 border-t border-white/8 pt-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px]">
                <LabeledField label="Faction name">
                  <TextInput
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    placeholder="Cherry Blossom Syndicate"
                    maxLength={32}
                  />
                </LabeledField>
                <LabeledField label="Tag" hint="2–5">
                  <TextInput
                    value={draft.tag}
                    onChange={(event) =>
                      setDraft({ ...draft, tag: event.target.value.toUpperCase().slice(0, 5) })
                    }
                    placeholder="CBS"
                    maxLength={5}
                  />
                </LabeledField>
              </div>
              <LabeledField label="Motto" hint={`${draft.motto.length}/90`}>
                <TextArea
                  value={draft.motto}
                  onChange={(event) => setDraft({ ...draft, motto: event.target.value.slice(0, 90) })}
                  rows={2}
                  placeholder="We bloom in silence, we rank in spring."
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
                      aria-label={`Colour ${color}`}
                      className={cx(
                        'h-6 w-6 rounded-full transition',
                        draft.color === color ? 'ring-2 ring-white/80' : 'hover:scale-110',
                      )}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
              <Toggle
                checked={draft.open}
                onChange={(open) => setDraft({ ...draft, open })}
                label="Open recruitment"
                description="Anyone can join instantly. Turn off to make the faction invite-only."
              />
              {error && (
                <p className="rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-2 text-[11.5px] text-rose-300">
                  {error}
                </p>
              )}
              <Button variant="primary" size="sm" icon={<Crown size={13} />} onClick={() => void submitCreate()}>
                Found faction
              </Button>
            </div>
          )}
        </section>
      )}

      {error && !showCreate && (
        <p className="rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-2 text-[11.5px] text-rose-300">
          {error}
        </p>
      )}

      <section className="glass rounded-2xl p-3.5">
        <SectionHeading
          title="Faction rankings"
          subtitle="Combined forest power of every crew"
          icon={<Trophy size={12} />}
        />
        {loading ? (
          <p className="py-4 text-center text-[11.5px] text-mist-500">Reading the banners…</p>
        ) : rankings.length === 0 ? (
          <EmptyState
            compact
            icon={<Users size={18} />}
            title="No factions yet"
            description="Found the first one and other gardeners will have somewhere to gather."
          />
        ) : (
          <ul className="stagger-rows space-y-1.5">
            {rankings.map((summary) => {
              const joined = mine?.id === summary.faction.id
              return (
                <li key={summary.faction.id}>
                  <div
                    className={cx(
                      'flex flex-wrap items-center gap-2.5 rounded-xl border px-2.5 py-2 transition',
                      joined
                        ? 'border-[rgba(var(--accent-rgb)/0.4)] bg-[rgba(var(--accent-rgb)/0.08)]'
                        : 'border-white/7 bg-white/[0.02] hover:border-white/16',
                    )}
                  >
                    <RankBadge rank={summary.rank} size={26} />
                    <FactionEmblem emblem={summary.faction.emblem} color={summary.faction.color} size={36} />
                    <button
                      onClick={() => setPreview(summary)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-[12.5px] text-mist-100">
                        {summary.faction.name}{' '}
                        <span className="text-[9.5px] text-mist-500">[{summary.faction.tag}]</span>
                      </p>
                      <p className="flex items-center gap-1.5 text-[10px] text-mist-500">
                        <Users size={9} /> {summary.faction.memberIds.length}
                        <span className="h-1 w-1 rounded-full bg-mist-600" />
                        +{summary.weekly.toLocaleString()} this week
                        {summary.members[0] && (
                          <>
                            <span className="h-1 w-1 rounded-full bg-mist-600" />
                            {summary.members[0].user.displayName || summary.members[0].user.username}
                          </>
                        )}
                      </p>
                    </button>
                    <div className="hidden w-28 sm:block">
                      <ScoreMeter
                        value={summary.power}
                        max={rankings[0]?.power ?? 1}
                        color={summary.faction.color}
                        height={5}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right font-display text-[14px] font-light text-white">
                      {summary.power.toLocaleString()}
                    </span>
                    {!mine && (
                      <Button
                        size="sm"
                        variant={summary.faction.open ? 'soft' : 'ghost'}
                        onClick={() =>
                          void handle(
                            () => joinFaction(user!.id, summary.faction.id),
                            `Welcome to ${summary.faction.name}`,
                          )
                        }
                      >
                        {summary.faction.open ? 'Join' : 'Invite only'}
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {preview && (
        <Modal
          open
          onClose={() => setPreview(null)}
          title={preview.faction.name}
          subtitle={`[${preview.faction.tag}] · rank #${preview.rank} of ${rankings.length} · ${preview.power.toLocaleString()} power`}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <FactionEmblem emblem={preview.faction.emblem} color={preview.faction.color} size={48} />
              <p className="min-w-0 flex-1 text-[12px] font-light italic leading-relaxed text-mist-400">
                “{preview.faction.motto || 'No motto yet.'}”
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Power', value: preview.power.toLocaleString() },
                { label: 'Members', value: preview.faction.memberIds.length },
                { label: 'Weekly', value: `+${preview.weekly.toLocaleString()}` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-white/7 bg-white/[0.02] px-2.5 py-2">
                  <p className="text-[9px] uppercase tracking-[0.14em] text-mist-500">{stat.label}</p>
                  <p className="mt-0.5 font-display text-[15px] font-light text-white">{stat.value}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-mist-500">Roster</p>
              <ul className="space-y-1">
                {preview.members.map((member) => (
                  <li key={member.user.id} className="flex items-center gap-2">
                    <RankBadge rank={member.rank} size={20} />
                    <UserAvatar
                      src={member.user.avatar}
                      name={member.user.displayName || member.user.username}
                      size={24}
                    />
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-mist-200">
                      {member.user.displayName || member.user.username}
                      {preview.faction.ownerId === member.user.id && (
                        <span className="ml-1 text-[9px] text-[#a17c3d]">leader</span>
                      )}
                    </span>
                    <span className="text-[11px] text-mist-400">{member.breakdown.total.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2 text-[10.5px] leading-relaxed text-mist-500">
              {preview.faction.open
                ? 'Open faction — anyone can join right away.'
                : 'Invite-only faction — ask its leader for a place.'}
            </p>
          </div>
        </Modal>
      )}
    </div>
  )
}
