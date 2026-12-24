import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './style.css';
import { urdu, t, startUrdu } from './urdu';

const GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
let pin = '';
async function api(url, body) {
  const r = await fetch('/api/' + url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'x-pin': pin }, body: body && JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
}
const say = e => alert(t(e.message || e));
const locate = set => navigator.geolocation.getCurrentPosition(p => set({ lat: p.coords.latitude, lng: p.coords.longitude }), () => say('Location blocked'));
const km = (a, b) => 111 * Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * Math.PI / 180));
const at = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function useLive(load) {
  useEffect(() => { load(); const e = new EventSource('/api/events'); e.onmessage = load; return () => e.close(); }, []);
}
const Field = p => <input required {...p} />;
const Drops = ({ value, set }) => <div className="drops">{GROUPS.map(g => <button type="button" key={g} className={value === g ? 'on' : ''} onClick={() => set(g)}><i><b>{g}</b></i></button>)}</div>;
const Where = ({ pos, set }) => <button type="button" className="ghost" onClick={() => locate(set)}>{pos.lat ? 'Location added ✓' : 'Add my location'}</button>;

function Home({ go, data }) {
  return <>
    <div className="hero"><h2>Every minute<br />can save a life.</h2><p>Blood donors and ambulances across Karachi.</p><div className="two"><button onClick={() => go('Request')}>I need help</button><button onClick={() => go('Donate')}>I want to donate</button></div></div>
    <div className="stats">{[[data.needs.length, 'need blood'], [data.donors.length, 'donors'], [data.hospitals.length, 'hospitals']].map(([n, t]) => <div key={t}><b>{n}</b>{t}</div>)}</div>
    <h3>Request a blood group</h3><Drops set={g => go('Request', g)} />
    <div className="grid">{[['Needs', '🩸', 'Who needs blood'], ['Donors', '🤝', 'Who can donate'], ['Nearby', '📍', 'Near me'], ['Ambulance', '🚑', 'List an ambulance'], ['Ranks', '🏆', 'Top donors'], ['Market', '🎁', 'Rewards']].map(([p, i, t]) => <button key={p} className="tile" onClick={() => go(p)}><i>{i}</i>{t}</button>)}</div>
    <h3>Ambulance helplines</h3>{data.helplines.map(([n, p]) => <article key={p} className="row"><span><strong>{n}</strong></span><a className="call" href={'tel:' + p}>Call {p}</a></article>)}
    <h3>Before you donate</h3><article>Eat first, drink water and tell the medical staff about any illness or medicine. They decide whether you can donate.</article></>;
}
function Request({ start, data }) {
  const [f, setF] = useState({ type: start ? 'blood' : 'ambulance', group: start || '', name: '', phone: '', address: '', note: '', hospital: '' });
  const [pos, setPos] = useState({}), [track, setTrack] = useState(null), [rec, setRec] = useState(null);
  const bind = k => ({ value: f[k], placeholder: k[0].toUpperCase() + k.slice(1), onChange: e => setF({ ...f, [k]: e.target.value }) });
  useLive(() => { const i = localStorage.track; if (i) api('track/' + i).then(setTrack).catch(() => {}); });
  async function voice() {
    if (rec) return rec.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), m = new MediaRecorder(stream), chunks = [];
      m.ondataavailable = e => chunks.push(e.data);
      m.onstop = () => { setRec(null); stream.getTracks().forEach(t => t.stop()); const r = new FileReader();
        r.onload = () => api('voice', { audio: r.result.split(',')[1], mime: m.mimeType.split(';')[0] }).then(v => setF(o => ({ ...o, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x)) }))).catch(say);
        r.readAsDataURL(new Blob(chunks)); };
      m.start(); setRec(m);
    } catch { say('Microphone blocked'); }
  }
  const send = e => { e.preventDefault(); api('requests', { ...f, ...pos }).then(r => { localStorage.track = r.id; return api('track/' + r.id); }).then(x => { setTrack(x); setF(o => ({ ...o, note: '' })); window.scrollTo(0, 0); alert(urdu ? 'درخواست بھیج دی گئی' : 'Request sent. The medical team can see it now.'); }).catch(say); };
  return <form onSubmit={send}>
    {track && <article><h3>Your {track.type}: {track.status}</h3>{track.times.map(([s, t]) => <p key={s}>{s} at {at(t)}</p>)}</article>}
    <div className="two">{['ambulance', 'blood'].map(t => <button type="button" key={t} className={f.type === t ? '' : 'ghost'} onClick={() => setF({ ...f, type: t })}>{t === 'blood' ? 'Blood' : 'Ambulance'}</button>)}</div>
    <button type="button" className="ghost" onClick={voice}>{rec ? 'Stop recording' : 'Record Urdu voice note'}</button>
    {f.type === 'blood' && <Drops value={f.group} set={group => setF({ ...f, group })} />}
    {f.type === 'blood' && <select required value={f.hospital} onChange={e => setF({ ...f, hospital: e.target.value })}><option value="">Which hospital?</option>{data.hospitals.map(h => <option key={h.name}>{h.name}</option>)}</select>}
    <input {...bind('name')} /><Field {...bind('phone')} type="tel" /><input {...bind('address')} /><Where pos={pos} set={setPos} /><textarea {...bind('note')} />
    <button>Send request</button></form>;
}
function Donate() {
  const [group, setGroup] = useState(''), [pos, setPos] = useState({}), [done, setDone] = useState(!!localStorage.donor);
  useEffect(() => {
    if (localStorage.donor) api('donors/' + localStorage.donor).catch(() => { localStorage.removeItem('donor'); setDone(false); });
  }, []);
  const send = e => {
    e.preventDefault();
    if (!group) return say('Pick a blood group');
    api('donors', { ...Object.fromEntries(new FormData(e.target)), consent: true, group, ...pos }).then(r => { localStorage.donor = r.id; setDone(true); }).catch(say);
  };
  if (done) return <article><h3>You are on the donor list</h3><p>The medical team will contact you when your blood matches.</p></article>;
  return <form onSubmit={send}><Drops value={group} set={setGroup} /><Field name="name" placeholder="Name" /><Field name="phone" type="tel" placeholder="Phone" /><Where pos={pos} set={setPos} />
    <label><input type="checkbox" required /> The medical team may contact me. My first name and rough area can be shown.</label><button>Join as donor</button></form>;
}
function Ambulance() {
  const [pos, setPos] = useState({});
  const send = e => { e.preventDefault(); const f = e.target; api('ambulances', { ...Object.fromEntries(new FormData(f)), ...pos }).then(() => { f.reset(); say('Submitted. It appears once the team verifies it.'); }).catch(say); };
  return <form onSubmit={send}><Field name="name" placeholder="Service or driver name" /><Field name="plate" placeholder="Number plate" /><Field name="phone" type="tel" placeholder="Phone" /><Where pos={pos} set={setPos} /><button>List ambulance</button></form>;
}
function Nearby({ data }) {
  const [pos, setPos] = useState({ lat: 24.8607, lng: 67.0011 }), el = useRef(), map = useRef();
  useEffect(() => { locate(setPos); map.current = L.map(el.current); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map.current); return () => map.current.remove(); }, []);
  const items = [...data.hospitals.map(x => ({ ...x, kind: 'Hospital', c: '#16245c' })), ...data.ambulances.map(x => ({ ...x, kind: 'Ambulance', c: '#e8890c' })), ...data.donors.filter(d => d.lat).map(x => ({ ...x, kind: x.group + ' donor', c: '#b3181d' }))].map(x => ({ ...x, d: km(pos, x) })).sort((a, b) => a.d - b.d);
  useEffect(() => { map.current.setView(pos, 13); const g = L.layerGroup().addTo(map.current);
    L.circleMarker(pos, { color: '#0a7d4b', radius: 10 }).addTo(g);
    items.forEach(i => { const t = document.createElement('span'); t.textContent = `${i.kind}: ${i.name}`; L.circleMarker(i, { color: i.c }).bindPopup(t).addTo(g); });
    return () => g.remove(); }, [pos, data]);
  return <><div ref={el} className="map" />{items.slice(0, 20).map((i, n) => <article key={n}><b style={{ color: i.c }}>{i.kind}</b> {i.name}, {i.d.toFixed(1)} km {i.phone && <a href={'tel:' + i.phone}>Call </a>}{i.kind === 'Hospital' && <a target="_blank" href={`https://maps.google.com/?q=${encodeURIComponent(i.name + ' Karachi')}`}>Directions</a>}</article>)}</>;
}
const Ranks = ({ data }) => <>{data.donors.map((d, i) => <article key={i} className="row"><b className="rank">{i + 1}</b><span>{d.name} ({d.group})</span><b>{d.donations} donations</b></article>)}{!data.donors.length && <p>No donors yet. Be the first.</p>}</>;
function Market({ data }) {
  const [me, setMe] = useState(null);
  useEffect(() => { if (localStorage.donor) api('donors/' + localStorage.donor).then(setMe).catch(() => {}); }, []);
  return <><div className="hero"><h2>{me?.points || 0} points</h2><p>Earn 100 for each donation the team confirms.</p></div>
    {data.rewards.map(r => <article key={r.id} className="row"><span>{r.name}</span><button disabled={!me || me.points < r.cost} onClick={() => api('redeem', { donor: me.id, reward: r.id }).then(setMe).catch(say)}>{r.cost} pts</button></article>)}
    {me?.claims.map((c, i) => <p key={i}>Claimed: {c}</p>)}</>;
}
function Team() {
  const [t, setT] = useState(null), [code, setCode] = useState(''), seen = useRef(null);
  const load = () => pin && api('team').then(j => { const n = j.requests.length; if (seen.current !== null && n > seen.current) { const a = new AudioContext(), o = a.createOscillator(); o.connect(a.destination); o.start(); o.stop(a.currentTime + .5); } seen.current = n; setT(j); }).catch(e => { pin = ''; say(e); });
  useLive(load);
  const act = u => api('team/' + u, {}).catch(say);
  if (!t) return <form onSubmit={e => { e.preventDefault(); pin = code; load(); }}><Field type="password" placeholder="Team PIN" value={code} onChange={e => setCode(e.target.value)} /><button>Start listening</button></form>;
  return <><p className="sos">Listening for requests</p>
    {t.pending.map(a => <article key={a.id}>New ambulance: {a.name}, {a.plate}, {a.phone} <button onClick={() => act('verify/' + a.id)}>Verify</button></article>)}
    {t.requests.map(r => <article key={r.id}><h3>{r.type === 'blood' ? r.group + ' blood' : 'Ambulance'}: {r.status}</h3><p>{r.name} <a href={'tel:' + r.phone}>{r.phone}</a><br />{r.hospital} {r.address} {r.lat && <a href={`https://maps.google.com/?q=${r.lat},${r.lng}`} target="_blank">Map</a>}<br />{r.note}</p><p>{r.times.map(([s, x]) => `${s} ${at(x)}`).join(', ')}</p>
      {r.status !== 'closed' && <>{r.matches.map(d => <p key={d.id}>{r.offers?.includes(d.id) && <b>Offered to donate: </b>}<a target="_blank" href={`https://wa.me/${d.phone.replace(/^\+/, '').replace(/^0/, '92')}?text=${encodeURIComponent(`Mehfooz: ${r.group} blood needed. Can you help?`)}`}>WhatsApp {d.name} ({d.group})</a> <button className="ghost" onClick={() => act('donated/' + d.id)}>Confirm donated</button></p>)}<button onClick={() => act('advance/' + r.id)}>Move to next status</button></>}</article>)}</>;
}
function Needs({ data, go }) {
  const offer = id => localStorage.donor ? api('offer/' + id, { donor: localStorage.donor }).then(() => say('Sent. The medical team will contact you.')).catch(say) : go('Donate');
  return <><h2>Who needs blood</h2>{data.needs.map(n => <article key={n.id} className="row need"><b className="badge">{n.group}</b><span><strong>{n.hospital || 'Hospital to be confirmed'}</strong><small>{n.demo ? 'Sample request' : 'Requested at ' + at(n.at)}</small></span><button onClick={() => offer(n.id)}>I can donate</button></article>)}</>;
}
function Donors({ data, go }) {
  const [g, setG] = useState('');
  const list = data.donors.filter(d => !g || d.group === g);
  return <><h2>Who can give blood</h2><p>Pick the donor group you are looking for. The medical team makes contact, so numbers stay private.</p><Drops value={g} set={x => setG(x === g ? '' : x)} />
    {list.map((d, i) => <article key={i} className="row"><b className="badge">{d.group}</b><span><strong>{d.name}</strong><small>{d.donations} donations{d.demo ? ', sample donor' : ''}</small></span><button onClick={() => go('Request', g || d.group)}>Request blood</button></article>)}
    {!list.length && <p>No {g} donors yet. Send a request so the team can search.</p>}</>;
}
const PAGES = { Needs, Donors, Home, Request, Donate, Nearby, Ambulance, Ranks, Market, Team };
function App() {
  const [[page, arg], setPage] = useState(['Home']), [data, setData] = useState({ donors: [], ambulances: [], rewards: [], needs: [], hospitals: [], helplines: [] });
  useLive(() => api('public').then(setData).catch(() => {}));
  const Page = PAGES[page], go = (p, a) => setPage([p, a]);
  return <><header><h1>Meh<span>fooz</span></h1><div><button className="ghost" onClick={() => { localStorage.lang = urdu ? 'en' : 'ur'; location.reload(); }}>{urdu ? 'English' : 'اردو'}</button> <button onClick={() => go('Team')}>Medical team</button></div></header><main><Page go={go} data={data} start={arg} /></main>
    <nav>{['Home', 'Needs', 'Donors', 'Nearby', 'Ranks', 'Market'].map(p => <button key={p} className={p === page ? 'on' : ''} onClick={() => go(p)}>{{ Needs: 'Needs help', Market: 'Rewards' }[p] || p}</button>)}</nav></>;
}
startUrdu();
createRoot(document.getElementById('root')).render(<App />);