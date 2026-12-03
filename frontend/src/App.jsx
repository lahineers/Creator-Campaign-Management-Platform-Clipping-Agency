import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowUpRight, BadgeCheck, BarChart3, Bell, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clapperboard, Moon, Sun, ClipboardList, Clock3, DollarSign, ExternalLink,
  Film, LayoutDashboard, Plus, Search, Settings, ShieldCheck, Sparkles,
  TrendingUp, Users, X, XCircle
} from 'lucide-react'
import { api } from './api'

const money = (n) => `$${Number(n || 0).toFixed(2)}`
const initials = (s = 'Clipper') => s.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase()

function Progress({ value = 0, color = 'violet' }) {
  const pct = Math.max(0, Math.min(100, value))
  return <div className="progress"><div className={`progress-fill ${color}`} style={{ width: `${pct}%` }} /></div>
}

function Stat({ label, value, note, icon: Icon, tone = 'purple' }) {
  return <div className="stat-card">
    <div className={`stat-icon ${tone}`}><Icon size={18} /></div>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-note">{note}</div>
  </div>
}

function App() {
  const [role, setRole] = useState('clipper')
  const [active, setActive] = useState('overview')
  const [campaigns, setCampaigns] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [dashboard, setDashboard] = useState({ campaigns: 0, submissions: 0, approved: 0, pending: 0, verified_views: 0 })
  const [clipperName, setClipperName] = useState('Alex Morgan')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [showCampaignForm, setShowCampaignForm] = useState(false)
  const [showSubmitForm, setShowSubmitForm] = useState(false)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ name: '', podcast_name: '', description: '', clip_target: 20, reward_per_1000_views: 1 })
  const [clipForm, setClipForm] = useState({ campaign_id: '', platform: 'TikTok', post_url: '' })
  const [reviewViews, setReviewViews] = useState({})
  const [theme, setTheme] = useState(() => localStorage.getItem('cf-theme') || 'light')
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('cf-theme', theme) }, [theme])

  const refresh = async () => {
    setError('')
    try {
      const [c, s, d] = await Promise.all([api.campaigns(), api.submissions(), api.dashboard()])
      setCampaigns(c); setSubmissions(s); setDashboard(d)
      if (!clipForm.campaign_id && c.length) setClipForm(v => ({ ...v, campaign_id: String(c[0].id) }))
    } catch (e) { setError(`${e.message}. Is the FastAPI backend running?`) }
    finally { setLoading(false) }
  }

  useEffect(() => { refresh() }, [])
  const mine = useMemo(() => submissions.filter(s => s.clipper_name.toLowerCase() === clipperName.toLowerCase()), [submissions, clipperName])
  const approvedMine = mine.filter(s => s.status === 'approved')
  const pendingMine = mine.filter(s => s.status === 'pending')
  const viewsMine = approvedMine.reduce((n, s) => n + s.views, 0)
  const earnings = approvedMine.reduce((n, s) => {
    const campaign = campaigns.find(c => c.id === s.campaign_id)
    return n + (s.views / 1000) * (campaign?.reward_per_1000_views || 0)
  }, 0)
  const filteredSubs = submissions.filter(s =>
    `${s.clipper_name} ${s.platform} ${s.post_url} ${s.status}`.toLowerCase().includes(search.toLowerCase())
  )
  const activeCampaigns = campaigns.filter(c => c.status === 'active')

  const notify = (message) => { setToast(message); setTimeout(() => setToast(''), 2800) }

  const createCampaign = async (e) => {
    e.preventDefault()
    try {
      await api.createCampaign({ ...form, clip_target: Number(form.clip_target), reward_per_1000_views: Number(form.reward_per_1000_views) })
      setShowCampaignForm(false); setForm({ name: '', podcast_name: '', description: '', clip_target: 20, reward_per_1000_views: 1 })
      await refresh(); notify('Campaign created successfully')
    } catch (e) { setError(e.message) }
  }

  const submitClip = async (e) => {
    e.preventDefault()
    try {
      await api.submitClip({ ...clipForm, campaign_id: Number(clipForm.campaign_id), clipper_name: clipperName })
      setShowSubmitForm(false); setClipForm(v => ({ ...v, post_url: '' }))
      await refresh(); notify('Clip submitted for review')
    } catch (e) { setError(e.message) }
  }

  const review = async (item, status) => {
    try {
      await api.review(item.id, {
        status,
        views: Number(reviewViews[item.id] ?? item.views ?? 0),
        admin_note: status === 'approved' ? 'Approved by campaign admin' : 'Please review campaign guidelines and resubmit if applicable.'
      })
      await refresh(); notify(`Submission ${status}`)
    } catch (e) { setError(e.message) }
  }

  const nav = role === 'admin'
    ? [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'campaigns', label: 'Campaigns', icon: Clapperboard }, { id: 'submissions', label: 'Submissions', icon: ClipboardList }]
    : role === 'creator'
    ? [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'campaigns', label: 'My campaigns', icon: Clapperboard }]
    : [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'campaigns', label: 'Explore campaigns', icon: Clapperboard }, { id: 'submissions', label: 'My submissions', icon: Film }]

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Clapperboard size={19} /></div><span>clip<span className="brand-accent">flow</span></span></div>
      <div className="workspace-label">Workspace</div>
      <div className="workspace"><div className="workspace-avatar">CF</div><div><strong>ClipFlow Studio</strong><small>Agency workspace</small></div><ChevronDown size={15} /></div>
      <div className="nav-label">Menu</div>
      <nav>{nav.map(item => <button key={item.id} className={`nav-item ${active === item.id ? 'selected' : ''}`} onClick={() => setActive(item.id)}><item.icon size={17} />{item.label}{item.id === 'submissions' && role === 'admin' && dashboard.pending > 0 && <span className="nav-count">{dashboard.pending}</span>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><strong>Need a hand?</strong><p>Check the campaign guide or contact your manager.</p><a href="mailto:hello@clipflow.example">Get support <ArrowUpRight size={13}/></a></div>
        <button className="nav-item"><Settings size={17}/>Settings</button>
        <div className="profile"><div className="profile-avatar">{initials(role === 'clipper' ? clipperName : role === 'admin' ? 'Studio Admin' : 'Podcast Owner')}</div><div className="profile-copy"><strong>{role === 'clipper' ? clipperName : role === 'admin' ? 'Studio Admin' : 'Podcast Owner'}</strong><small>{role === 'clipper' ? 'Clipper account' : `${role} account`}</small></div><button className="icon-btn" title="Profile"><ChevronDown size={15}/></button></div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <div className="breadcrumb">Workspace <span>/</span> <strong>{nav.find(n => n.id === active)?.label || 'Overview'}</strong></div>
        <div className="top-actions">
          <div className="role-switch"><span>Preview as</span><select value={role} onChange={e => { setRole(e.target.value); setActive('overview') }}><option value="clipper">Clipper</option><option value="admin">Admin</option><option value="creator">Creator</option></select></div>
          <button className="icon-btn" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} title={theme === 'light' ? 'Dark mode' : 'Light mode'}>{theme === 'light' ? <Moon size={18}/> : <Sun size={18}/>}</button>
          <button className="icon-btn notification" aria-label="Notifications"><Bell size={18}/><i /></button>
          <div className="top-avatar">{initials(role === 'clipper' ? clipperName : role === 'admin' ? 'Studio Admin' : 'Podcast Owner')}</div>
        </div>
      </header>

      <div className="page-content">
        {error && <div className="alert"><XCircle size={17}/><span>{error}</span><button onClick={() => setError('')}><X size={15}/></button></div>}
        {loading ? <div className="loading">Loading your workspace…</div> : <>
          {active === 'overview' && role === 'clipper' && <ClipperOverview
            name={clipperName} setName={setClipperName} mine={mine} approved={approvedMine.length} pending={pendingMine.length}
            views={viewsMine} earnings={earnings} campaigns={campaigns} onSubmit={() => setShowSubmitForm(true)} />}
          {active === 'overview' && role !== 'clipper' && <AdminOverview role={role} dashboard={dashboard} campaigns={campaigns} submissions={submissions} onCreate={() => setShowCampaignForm(true)} onReview={() => {setRole('admin');setActive('submissions')}} />}
          {active === 'campaigns' && <CampaignsPage role={role} submissions={submissions} campaigns={role === 'clipper' ? activeCampaigns : campaigns} onCreate={() => setShowCampaignForm(true)} onSubmit={(id) => { if (id) setClipForm(v => ({ ...v, campaign_id: String(id) })); setShowSubmitForm(true) }} />}
          {active === 'submissions' && role === 'admin' && <SubmissionsPage submissions={filteredSubs} search={search} setSearch={setSearch} reviewViews={reviewViews} setReviewViews={setReviewViews} onReview={review} />}
          {active === 'submissions' && role === 'clipper' && <MySubmissions submissions={mine} />}
        </>}
      </div>
    </main>

    {showCampaignForm && <Modal title="Create a campaign" onClose={() => setShowCampaignForm(false)}><form className="form-stack" onSubmit={createCampaign}>
      <label>Campaign name<input required value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="e.g. Founder Stories - Season 1"/></label>
      <label>Podcast / creator name<input required value={form.podcast_name} onChange={e => setForm({...form, podcast_name:e.target.value})} placeholder="e.g. The Growth Podcast"/></label>
      <label>Campaign brief<textarea value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Describe the content, audience and clip guidelines…"/></label>
      <div className="form-grid"><label>Approved clip target<input type="number" min="1" value={form.clip_target} onChange={e => setForm({...form, clip_target:e.target.value})}/></label><label>Reward / 1,000 views ($)<input type="number" min="0" step=".1" value={form.reward_per_1000_views} onChange={e => setForm({...form, reward_per_1000_views:e.target.value})}/></label></div>
      <div className="modal-actions"><button type="button" className="btn secondary" onClick={() => setShowCampaignForm(false)}>Cancel</button><button className="btn primary"><Plus size={16}/> Create campaign</button></div>
    </form></Modal>}

    {showSubmitForm && <Modal title="Submit a clip" onClose={() => setShowSubmitForm(false)}><form className="form-stack" onSubmit={submitClip}>
      <label>Your display name<input value={clipperName} onChange={e => setClipperName(e.target.value)} required/></label>
      <label>Campaign<select required value={clipForm.campaign_id} onChange={e => setClipForm({...clipForm,campaign_id:e.target.value})}>{activeCampaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Platform<select value={clipForm.platform} onChange={e => setClipForm({...clipForm,platform:e.target.value})}><option>TikTok</option><option>Instagram Reels</option><option>YouTube Shorts</option><option>Facebook</option><option>X</option></select></label>
      <label>Public post URL<input type="url" required value={clipForm.post_url} onChange={e => setClipForm({...clipForm,post_url:e.target.value})} placeholder="https://…"/></label>
      <p className="form-hint">Submit a publicly accessible post URL. Your clip will remain pending until the campaign admin reviews it.</p>
      <div className="modal-actions"><button type="button" className="btn secondary" onClick={() => setShowSubmitForm(false)}>Cancel</button><button className="btn primary"><Film size={16}/> Submit for review</button></div>
    </form></Modal>}
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </div>
}

function PageHeading({ eyebrow, title, subtitle, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>
}

function ClipperOverview({ name, setName, mine, approved, pending, views, earnings, campaigns, onSubmit }) {
  const target = 10
  const pct = Math.min(100, Math.round(approved / target * 100))
  return <>
    <PageHeading eyebrow="CLIPPER WORKSPACE" title="Your creator dashboard" subtitle="Track your submissions, campaign progress and rewards." action={<button className="btn primary" onClick={onSubmit}><Plus size={16}/> Submit a clip</button>} />
    <div className="welcome-strip"><div className="welcome-symbol"><Sparkles size={20}/></div><div><strong>Good work starts with consistency.</strong><p>Keep publishing quality clips and watch your campaign progress grow.</p></div><div className="welcome-edit"><label>Demo profile</label><input value={name} onChange={e => setName(e.target.value)} /></div></div>
    <div className="stats-grid">
      <Stat label="Approved clips" value={approved} note={`${pending} awaiting review`} icon={BadgeCheck} tone="green"/>
      <Stat label="Verified views" value={views.toLocaleString()} note="Across approved clips" icon={TrendingUp} tone="blue"/>
      <Stat label="Estimated rewards" value={money(earnings)} note="Based on approved views" icon={DollarSign} tone="purple"/>
      <Stat label="Total submissions" value={mine.length} note="All campaigns" icon={Film} tone="orange"/>
    </div>
    <div className="content-grid">
      <section className="panel progress-panel">
        <div className="panel-heading"><div><h2>Campaign progress</h2><p>Your approved clips toward the sample milestone</p></div><span className="subtle-pill">Active</span></div>
        <div className="milestone-row"><div><span className="big-number">{approved}<small> / {target}</small></span><p>approved clips</p></div><div className="progress-percent">{pct}%</div></div>
        <Progress value={pct}/>
        <div className="progress-legend"><span><i className="dot purple-dot"/> Approved clips</span><span>{Math.max(0,target-approved)} more to milestone</span></div>
        <div className="milestone-note"><Sparkles size={16}/><span>Only approved submissions count toward your clip milestone. Actual campaign targets and rewards are set by the campaign owner.</span></div>
      </section>
      <section className="panel activity-panel">
        <div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest submissions</p></div></div>
        {mine.length ? mine.slice(0,4).map(s => <div className="activity-row" key={s.id}><div className="activity-icon"><Film size={16}/></div><div className="activity-copy"><strong>{s.platform} submission</strong><small>{new Date(s.submitted_at).toLocaleDateString()}</small></div><Status status={s.status}/></div>) : <Empty text="No submissions yet. Submit your first clip to get started."/>}
      </section>
    </div>
    <section className="panel campaign-section"><div className="panel-heading"><div><h2>Available campaigns</h2><p>Choose a campaign and start creating.</p></div><span className="text-link">{campaigns.filter(c=>c.status==='active').length} active</span></div>
      <div className="campaign-mini-grid">{campaigns.filter(c=>c.status==='active').slice(0,3).map(c=><CampaignCard key={c.id} campaign={c}/>)}</div>
    </section>
  </>
}

function AdminOverview({ role, dashboard, campaigns, submissions, onCreate, onReview }) {
  const recent = submissions.slice(0,5)
  return <>
    <PageHeading eyebrow={role === 'admin' ? 'AGENCY CONTROL CENTRE' : 'CREATOR WORKSPACE'} title={role === 'admin' ? 'Campaign overview' : 'Your campaign overview'} subtitle={role === 'admin' ? 'A live snapshot of your campaign network.' : 'Monitor the distribution performance of your campaigns.'} action={role === 'admin' && <button className="btn primary" onClick={onCreate}><Plus size={16}/> New campaign</button>} />
    <div className="stats-grid">
      <Stat label="Total campaigns" value={dashboard.campaigns} note="Campaigns created" icon={Clapperboard} tone="purple"/>
      <Stat label="Clip submissions" value={dashboard.submissions} note="Across all campaigns" icon={Film} tone="blue"/>
      <Stat label="Approved clips" value={dashboard.approved} note={`${dashboard.pending} pending review`} icon={BadgeCheck} tone="green"/>
      <Stat label="Verified views" value={dashboard.verified_views.toLocaleString()} note="Admin-reviewed views" icon={TrendingUp} tone="orange"/>
    </div>
    <div className="content-grid">
      <section className="panel"><div className="panel-heading"><div><h2>Campaigns</h2><p>Performance at a glance</p></div></div>
        {campaigns.length ? campaigns.slice(0,5).map(c => {
          const approved = submissions.filter(s=>s.campaign_id===c.id && s.status==='approved').length
          const pct = Math.min(100,Math.round(approved/Math.max(1,c.clip_target)*100))
          return <div className="campaign-progress-row" key={c.id}><div className="campaign-row-top"><div><strong>{c.name}</strong><small>{c.podcast_name}</small></div><span>{approved}/{c.clip_target}</span></div><Progress value={pct}/></div>
        }) : <Empty text="Create your first campaign to start tracking distribution."/>}
      </section>
      <section className="panel"><div className="panel-heading"><div><h2>Needs your attention</h2><p>Submissions waiting for review</p></div><button className="text-button" onClick={onReview}>View queue <ArrowUpRight size={14}/></button></div>
        {submissions.filter(s=>s.status==='pending').slice(0,4).length ? submissions.filter(s=>s.status==='pending').slice(0,4).map(s=><div className="activity-row" key={s.id}><div className="activity-icon"><Clock3 size={16}/></div><div className="activity-copy"><strong>{s.clipper_name}</strong><small>{s.platform} · {new Date(s.submitted_at).toLocaleDateString()}</small></div><Status status="pending"/></div>) : <Empty text="You're all caught up. No pending submissions."/>}
      </section>
    </div>
    <section className="panel table-panel"><div className="panel-heading"><div><h2>Latest submissions</h2><p>Recent activity across your campaigns</p></div></div><SubmissionTable submissions={recent}/></section>
  </>
}

function CampaignsPage({ role, campaigns, submissions, onCreate, onSubmit }) {
  if (role === 'clipper') return <Discover campaigns={campaigns} submissions={submissions} onSubmit={onSubmit} />
  return <>
    <PageHeading eyebrow="CAMPAIGN LIBRARY" title={role === 'clipper' ? 'Explore campaigns' : 'Campaign management'} subtitle={role === 'clipper' ? 'Find a podcast campaign that fits your audience.' : 'Create and monitor your distribution campaigns.'} action={role === 'admin' && <button className="btn primary" onClick={onCreate}><Plus size={16}/> New campaign</button>}/>
    {campaigns.length ? <div className="campaign-grid">{campaigns.map(c=><div className="campaign-card-large" key={c.id}><div className="campaign-art"><div className="art-orbit"/><div className="art-icon"><Clapperboard size={25}/></div><span>CREATOR CAMPAIGN</span></div><div className="campaign-card-body"><div className="card-title-row"><div><h3>{c.name}</h3><p>{c.podcast_name}</p></div><Status status={c.status}/></div><p className="campaign-description">{c.description || 'Create short-form clips from this podcast and distribute them to relevant audiences.'}</p><div className="campaign-facts"><div><small>Clip target</small><strong>{c.clip_target}</strong></div><div><small>Reward rate</small><strong>{money(c.reward_per_1000_views)} <em>/ 1k views</em></strong></div></div>{role==='clipper' && <button className="btn primary full" onClick={onSubmit}>Submit a clip <ArrowUpRight size={15}/></button>}</div></div>)}</div> : <div className="panel"><Empty text="No campaigns yet. Once a campaign is created, it will appear here."/></div>}
  </>
}


const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const mask = (n = '') => { const h = n.toLowerCase().replace(/\s+/g, ''); return '@' + (h.length <= 4 ? h : `${h.slice(0, 2)}•••${h.slice(-2)}`) }

function DiscoverCard({ c, st, rank, onSubmit }) {
  const approved = st?.approved || 0
  const left = Math.max(0, c.clip_target - approved)
  const pct = Math.min(100, Math.round(approved / Math.max(1, c.clip_target) * 100))
  const open = c.status === 'active'
  return <article className="d-card">
    <div className="d-banner"><span className="d-ghost" aria-hidden="true">{c.name}</span><span className="d-kicker">Clipping campaign</span></div>
    <div className="d-id">
      <span className="d-avatar">{c.name[0]?.toUpperCase()}</span>
      <div className="d-badges">{rank && <span className="d-pill">#{rank}</span>}<span className={`d-pill live${open ? '' : ' off'}`}><i />{open ? 'Live' : 'Closed'}</span></div>
    </div>
    <div className="d-title"><h3>{c.name}</h3><p>{c.podcast_name}</p></div>
    <div className="d-stats">
      <div><span>Pays</span><b>{money(c.reward_per_1000_views)} <em>/ 1K</em></b><small>{money(c.reward_per_1000_views * 1000)} per 1M</small></div>
      <div><span>Clips approved</span><b>{approved} <em>of {c.clip_target}</em></b><small>{pct}% of target</small></div>
      <div><span>Verified views</span><b>{compact.format(st?.views || 0)}</b><small>Across approved clips</small></div>
      <div><span>Spots left</span><b>{left}</b><small>Clips still needed</small></div>
    </div>
    <button className="d-cta" disabled={!open} onClick={() => onSubmit(c.id)}>{open ? 'Submit a clip' : 'Not taking clips'} {open && <ArrowUpRight size={15} />}</button>
  </article>
}

function Discover({ campaigns, submissions, onSubmit }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('pay')
  const rail = useRef(null)
  const go = (d) => rail.current?.scrollBy({ left: d * rail.current.clientWidth * 0.8, behavior: 'smooth' })
  const stats = useMemo(() => {
    const m = {}
    submissions.forEach(s => { const x = (m[s.campaign_id] ||= { approved: 0, views: 0 }); if (s.status === 'approved') { x.approved++; x.views += s.views } })
    return m
  }, [submissions])
  const byPay = [...campaigns].sort((a, b) => b.reward_per_1000_views - a.reward_per_1000_views)
  const room = (c) => c.clip_target - (stats[c.id]?.approved || 0)
  const list = campaigns
    .filter(c => `${c.name} ${c.podcast_name} ${c.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort === 'pay' ? b.reward_per_1000_views - a.reward_per_1000_views : sort === 'views' ? (stats[b.id]?.views || 0) - (stats[a.id]?.views || 0) : sort === 'room' ? room(b) - room(a) : b.id - a.id)
  const topClips = submissions.filter(s => s.status === 'approved').sort((a, b) => b.views - a.views).slice(0, 12)
  const totalViews = topClips.reduce((n, s) => n + s.views, 0)
  const campName = (id) => campaigns.find(c => c.id === id)?.name || ''

  return <>
    <PageHeading title="Discover campaigns" subtitle="Every campaign taking clips right now. Pick one, post your clip, get paid per verified view." />
    {byPay.length > 0 && <section className="d-section">
      <div className="d-head row">
        <div><h2>Featured campaigns</h2><p>The highest paying campaigns right now</p></div>
        <div className="d-arrows"><button onClick={() => go(-1)} aria-label="Scroll left"><ChevronLeft size={18} /></button><button onClick={() => go(1)} aria-label="Scroll right"><ChevronRight size={18} /></button></div>
      </div>
      <div className="d-rail" ref={rail}>{byPay.slice(0, 8).map((c, i) => <DiscoverCard key={c.id} c={c} st={stats[c.id]} rank={i < 3 ? i + 1 : null} onSubmit={onSubmit} />)}</div>
    </section>}
    {topClips.length > 0 && <section className="d-section d-clips">
      <div className="d-clips-intro"><h2>Top clips</h2><p>Most viewed approved clips</p><strong>{compact.format(totalViews)} <em>views across these clips</em></strong></div>
      <div className="d-rail clips">{topClips.map(s => <a className="d-tile" key={s.id} href={s.post_url} target="_blank" rel="noreferrer" style={{ '--h': (s.campaign_id * 67) % 360 }}>
        <span className="d-plat">{s.platform}</span>
        <div><b>{compact.format(s.views)} <em>views</em></b><span>{mask(s.clipper_name)}</span><small>{campName(s.campaign_id)}</small></div>
      </a>)}</div>
    </section>}
    <section className="d-section">
      <div className="d-head row">
        <div><h2>All campaigns</h2><p>{list.length} {list.length === 1 ? 'campaign' : 'campaigns'} · {list.filter(c => c.status === 'active').length} live</p></div>
        <div className="d-tools">
          <div className="search-box"><Search size={16}/><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search campaigns or podcasts" /></div>
          <select className="d-select" value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort campaigns">
            <option value="pay">Highest paying</option><option value="views">Most verified views</option><option value="room">Most clips needed</option><option value="new">Newest</option>
          </select>
        </div>
      </div>
      {list.length ? <div className="d-grid">{list.map(c => <DiscoverCard key={c.id} c={c} st={stats[c.id]} onSubmit={onSubmit} />)}</div> : <div className="panel"><Empty text="No campaigns match your search." /></div>}
    </section>
  </>
}

function SubmissionsPage({ submissions, search, setSearch, reviewViews, setReviewViews, onReview }) {
  return <>
    <PageHeading eyebrow="MODERATION QUEUE" title="Clip submissions" subtitle="Review links, verify view counts and approve eligible clips."/>
    <div className="panel table-panel"><div className="table-toolbar"><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search creator, platform or URL…"/></div><span className="subtle-pill">{submissions.filter(s=>s.status==='pending').length} pending in results</span></div>
      <div className="review-list">{submissions.map(s=><div className="review-item" key={s.id}><div className="review-main"><div className="clip-thumb"><Film size={19}/></div><div className="review-info"><strong>{s.clipper_name}</strong><span>{s.platform} · Submitted {new Date(s.submitted_at).toLocaleDateString()}</span><a href={s.post_url} target="_blank" rel="noreferrer">{s.post_url} <ExternalLink size={12}/></a></div></div><div className="review-actions"><Status status={s.status}/>{s.status==='pending' ? <><label className="views-input">Verified views<input type="number" min="0" value={reviewViews[s.id] ?? 0} onChange={e=>setReviewViews(v=>({...v,[s.id]:e.target.value}))}/></label><button className="btn approve" onClick={()=>onReview(s,'approved')}><Check size={14}/> Approve</button><button className="btn reject" onClick={()=>onReview(s,'rejected')}><X size={14}/> Reject</button></> : <span className="reviewed-label">Reviewed</span>}</div></div>)}</div>
      {!submissions.length && <Empty text="No submissions found yet."/>}
    </div>
  </>
}

function MySubmissions({ submissions }) {
  return <><PageHeading eyebrow="YOUR CONTENT" title="My submissions" subtitle="Every clip you've submitted and its latest review status."/><div className="panel table-panel"><SubmissionTable submissions={submissions}/>{!submissions.length && <Empty text="You haven't submitted any clips yet."/>}</div></>
}

function CampaignCard({ campaign }) {
  return <div className="campaign-mini"><div className="mini-art"><Clapperboard size={19}/></div><div className="mini-copy"><strong>{campaign.name}</strong><small>{campaign.podcast_name}</small><span>{campaign.clip_target} clip target · {money(campaign.reward_per_1000_views)}/1k views</span></div></div>
}

function SubmissionTable({ submissions }) {
  if (!submissions.length) return <Empty text="No submissions to display."/>
  return <div className="table-scroll"><table><thead><tr><th>Clipper</th><th>Platform</th><th>Submitted</th><th>Views</th><th>Status</th></tr></thead><tbody>{submissions.map(s=><tr key={s.id}><td><div className="table-person"><span>{initials(s.clipper_name)}</span><strong>{s.clipper_name}</strong></div></td><td>{s.platform}</td><td>{new Date(s.submitted_at).toLocaleDateString()}</td><td>{s.views.toLocaleString()}</td><td><Status status={s.status}/></td></tr>)}</tbody></table></div>
}

function Status({ status }) {
  const map = { approved: ['success','Approved'], pending: ['warning','Pending'], rejected: ['danger','Rejected'], active: ['success','Active'], paused: ['neutral','Paused'] }
  const [tone,label] = map[status] || ['neutral',status]
  return <span className={`status ${tone}`}><i/>{label}</span>
}

function Empty({ text }) { return <div className="empty-state"><div className="empty-icon"><ClipboardList size={20}/></div><p>{text}</p></div> }

function Modal({ title, children, onClose }) {
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal"><div className="modal-header"><h2>{title}</h2><button className="icon-btn" onClick={onClose}><X size={18}/></button></div>{children}</div></div>
}

export default App
