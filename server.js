import express from 'express';
import fs from 'fs';
import 'dotenv/config';
import { MongoClient } from 'mongodb';
const app = express();
app.use(express.json({ limit: '8mb' }));
app.use(express.static('dist'));
const PIN = process.env.TEAM_PIN || '1234';
const pt = (name, lat, lng) => ({ name, lat, lng });
const HOSPITALS = [pt('Jinnah Hospital (JPMC)', 24.8517, 67.0447), pt('Civil Hospital Karachi', 24.859, 67.0105), pt('Aga Khan University Hospital', 24.892, 67.0748), pt('Liaquat National Hospital', 24.8916, 67.068), pt('Indus Hospital, Korangi', 24.821, 67.115), pt('Abbasi Shaheed Hospital', 24.9207, 67.0308)].map((h, i) => ({ ...h, id: `h${i + 1}` }));
const db = fs.existsSync('data.json') ? JSON.parse(fs.readFileSync('data.json')) : { requests: [], donors: [], ambulances: [], hospitals: [] };
db.hospitals = db.hospitals?.length ? db.hospitals : HOSPITALS;
const live = new Set();
const COLS = ['requests', 'donors', 'ambulances', 'hospitals'];
let mongo, queue = Promise.resolve();
const store = async () => {
  for (const c of COLS) if (db[c].length) await mongo.collection(c).bulkWrite(db[c].map(x => ({ replaceOne: { filter: { id: x.id }, replacement: { ...x, _id: x.id }, upsert: true } })));
};
if (process.env.MONGODB_URI) {
  mongo = (await new MongoClient(process.env.MONGODB_URI).connect()).db('mehfooz');
  for (const c of COLS) {
    const rows = await mongo.collection(c).find({}, { projection: { _id: 0 } }).toArray();
    if (rows.length) db[c] = c === 'requests' ? rows.sort((x, y) => y.times[0][1] - x.times[0][1]) : rows;
  }
  await store();
  console.log('MongoDB connected');
} else console.log('No MONGODB_URI, saving to data.json');
const commit = () => {
  if (mongo) queue = queue.then(store).catch(e => console.error('MongoDB save failed:', e.message));
  else fs.writeFileSync('data.json', JSON.stringify(db));
  live.forEach(r => r.write('data: x\n\n'));
};
const id = () => crypto.randomUUID();
const s = (v, n = 120) => String(v || '').trim().slice(0, n);
const phone = v => s(v, 16).replace(/[\s-]/g, '');
const ok = p => /^\+?\d{10,14}$/.test(p);
const GROUPS = ['O-','O+','A-','A+','B-','B+','AB-','AB+'];
const fits = (d, r) => [...d.slice(0, -1).replace('O', '')].every(a => r.slice(0, -1).includes(a)) && (d.endsWith('-') || r.endsWith('+'));
const bad = (res, error) => res.status(400).json({ error });
const team = (req, res, next) => req.get('x-pin') === PIN ? next() : res.status(401).json({ error: 'Wrong team PIN' });
const loc = b => ({ lat: Number(b.lat) || null, lng: Number(b.lng) || null });
const coarse = v => v && Math.round(v * 100) / 100;
const REWARDS = [{ id: 'tee', name: 'Mehfooz T-shirt', cost: 200 }, { id: 'check', name: 'Health check voucher', cost: 300 }, { id: 'kit', name: 'First aid kit', cost: 500 }];

const HELPLINES = [['Edhi Ambulance', '115'], ['Chhipa Ambulance', '1020'], ['Rescue 1122', '1122']];
const UNITS = [pt('Demo unit, Gulshan', 24.918, 67.097), pt('Demo unit, Saddar', 24.856, 67.022), pt('Demo unit, North Nazimabad', 24.942, 67.045)].map(a => ({ ...a, demo: true }));
const SAMPLE = [['Sample Ali', 'O+', 24.92, 67.09, 6], ['Sample Sara', 'A+', 24.87, 67.03, 4], ['Sample Hamza', 'B+', 24.94, 67.05, 3], ['Sample Ayesha', 'O-', 24.89, 67.07, 2], ['Sample Bilal', 'AB+', 24.83, 67.12, 1]].map(([name, group, lat, lng, donations]) => ({ name, group, lat, lng, donations, demo: true }));
const NEEDS = [['s1', 'O+', 'Jinnah Hospital (JPMC)'], ['s2', 'B-', 'Civil Hospital Karachi'], ['s3', 'A+', 'Liaquat National Hospital']].map(([id, group, hospital]) => ({ id, group, hospital, demo: true }));

app.get('/api/events', (req, res) => { res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' }); res.flushHeaders(); live.add(res); req.on('close', () => live.delete(res)); });
// Public data: no phones, donor locations rounded to about 1 km
app.get('/api/public', (req, res) => res.json({
  donors: [...db.donors, ...SAMPLE].map(d => ({ demo: d.demo, name: d.demo ? d.name : d.name.split(' ')[0], group: d.group, lat: coarse(d.lat), lng: coarse(d.lng), donations: d.donations, total: d.donations * 100 })).sort((a, b) => b.donations - a.donations),
  ambulances: [...db.ambulances.filter(a => a.verified), ...UNITS], rewards: REWARDS, hospitals: db.hospitals, helplines: HELPLINES,
  needs: [...db.requests.filter(r => r.type === 'blood' && r.status !== 'closed').map(r => ({ id: r.id, group: r.group, hospital: r.hospital, at: r.times[0][1] })), ...NEEDS] }));

app.post('/api/donors', (req, res) => {
  const b = req.body, d = { name: s(b.name), group: b.group, phone: phone(b.phone), ...loc(b) };
  if (!d.name || !GROUPS.includes(d.group) || !ok(d.phone) || !b.consent) return bad(res, 'Fill name, group, phone and consent');
  if (db.donors.some(x => x.phone === d.phone)) return bad(res, 'This phone is already registered');
  Object.assign(d, { id: id(), donations: 0, points: 0, claims: [] }); db.donors.push(d); commit(); res.json({ id: d.id });
});
app.get('/api/donors/:id', (req, res) => { const d = db.donors.find(x => x.id === req.params.id); d ? res.json(d) : res.status(404).json({ error: 'Register as a donor first' }); });
app.post('/api/redeem', (req, res) => {
  const d = db.donors.find(x => x.id === req.body.donor), r = REWARDS.find(x => x.id === req.body.reward);
  if (!d || !r) return bad(res, 'Register as a donor first');
  if (d.points < r.cost) return bad(res, 'Not enough points yet');
  d.points -= r.cost; d.claims.push(r.name); commit(); res.json(d);
});
app.post('/api/ambulances', (req, res) => {
  const b = req.body, a = { id: id(), name: s(b.name), plate: s(b.plate, 20), phone: phone(b.phone), verified: false, ...loc(b) };
  if (!a.name || !a.plate || !ok(a.phone) || !a.lat) return bad(res, 'Fill every field and add location');
  db.ambulances.push(a); commit(); res.json(a);
});
app.post('/api/requests', (req, res) => {
  const b = req.body, r = { type: b.type, group: b.group, name: s(b.name), phone: phone(b.phone), address: s(b.address, 200), note: s(b.note, 400), hospital: s(b.hospital), offers: [], ...loc(b) };
  if (!['ambulance', 'blood'].includes(r.type) || (r.type === 'blood' && !GROUPS.includes(r.group))) return bad(res, 'Choose what you need');
  if (!ok(r.phone) || (!r.address && !r.lat)) return bad(res, 'Add a valid phone and your location');
  Object.assign(r, { id: id(), status: 'new', times: [['new', Date.now()]] }); db.requests.unshift(r); commit(); res.json({ id: r.id });
});
app.post('/api/offer/:id', (req, res) => {
  const r = db.requests.find(x => x.id === req.params.id && x.status !== 'closed'), d = db.donors.find(x => x.id === req.body.donor);
  if (!d) return bad(res, 'Register as a donor first');
  if (!r) return bad(res, 'This is a sample or closed request');
  if (!fits(d.group, r.group)) return bad(res, `${d.group} cannot donate to ${r.group}`);
  if (!(r.offers ||= []).includes(d.id)) r.offers.push(d.id);
  commit(); res.json({});
});
app.get('/api/track/:id', (req, res) => { const r = db.requests.find(x => x.id === req.params.id); r ? res.json({ type: r.type, status: r.status, times: r.times }) : res.status(404).json({}); });
app.get('/api/team', team, (req, res) => res.json({ pending: db.ambulances.filter(a => !a.verified),
  requests: db.requests.map(r => ({ ...r, matches: r.type === 'blood' ? db.donors.filter(d => fits(d.group, r.group)) : [] })) }));
app.post('/api/team/verify/:id', team, (req, res) => { const a = db.ambulances.find(x => x.id === req.params.id); if (a) a.verified = true; commit(); res.json({}); });
app.post('/api/team/advance/:id', team, (req, res) => {
  const r = db.requests.find(x => x.id === req.params.id), next = { new: 'accepted', accepted: 'on the way', 'on the way': 'closed' }[r?.status];
  if (!next) return bad(res, 'Cannot update');
  r.status = next; r.times.push([next, Date.now()]); commit(); res.json({});
});
app.post('/api/team/donated/:id', team, (req, res) => { const d = db.donors.find(x => x.id === req.params.id); if (!d) return bad(res, 'No donor'); d.donations++; d.points += 100; commit(); res.json({}); });
app.post('/api/voice', async (req, res) => {
  try {
    const out = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-flash-latest'}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Urdu emergency voice note. Return JSON only with keys type ("ambulance" or "blood"), group, address, note (short English). Use "" for anything not said.' }, { inline_data: { mime_type: req.body.mime, data: req.body.audio } }] }], generationConfig: { responseMimeType: 'application/json' } }) });
    res.json(JSON.parse((await out.json()).candidates[0].content.parts[0].text));
  } catch { res.status(502).json({ error: 'Voice note failed. Type the details.' }); }
});
if (!process.env.VERCEL) {
  app.listen(process.env.PORT || 3000, () => console.log('Open http://localhost:3000'));
}

export default app;