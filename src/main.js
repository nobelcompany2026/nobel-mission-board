import './styles.css';
import { HermesGateway, getRuntime, loadSessionAnchor, saveSessionAnchor, sessionCapabilitySummary } from './sessionAdapter.js';

const state = {
  page: 'chat',
  assetTab: 'video',
  product: 0,
  asset: 0,
  sessionId: loadSessionAnchor(),
  gateway: new HermesGateway(),
  runtime: getRuntime(),
};

const products = [
  { name: 'เครื่องดูดฝุ่นพกพา', score: 82, hook: 'โต๊ะรกใน 5 วิ', note: 'before/after ชัด', assets: 'รูป 3 · คลิป 1 · สคริปต์ 1' },
  { name: 'กล่องจัดสายไฟ', score: 79, hook: 'มุมรก → มุมแพง', note: 'บ้านรก → บ้านเรียบร้อย', assets: 'รูป 2 · รอคลิป' },
  { name: 'ไฟ LED แต่งโต๊ะ', score: 74, hook: 'เปลี่ยนโต๊ะ 199฿', note: 'ภาพสวย · lifestyle', assets: 'รอรูปสินค้า' },
];

const pages = {
  chat: ['Chat', 'คุยกับ NOBEL'],
  affiliate: ['Affiliate Factory', 'คัดสินค้า → สคริปต์ → asset → วัดผล'],
  assets: ['Asset Preview', 'ตรวจคลิป รูป สคริปต์ และลิงก์'],
  approvals: ['Approvals', 'ตัดสินใจเฉพาะเรื่องที่ต้องใช้สิทธิ์ Aoo'],
};

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

function setPage(page) {
  state.page = page;
  render();
}

function renderShell() {
  const [title, sub] = pages[state.page];
  return el('div', { class: 'app' }, [
    el('aside', { class: 'sidebar' }, [
      el('div', { class: 'brand' }, [el('div', { class: 'over', text: 'Aoo · NOBEL' }), el('h1', { text: 'Mission Board' })]),
      el('div', { class: 'nav-label', text: 'Workspace' }),
      el('nav', { class: 'nav', 'aria-label': 'main navigation' }, Object.entries(pages).map(([id, meta]) =>
        el('button', { class: state.page === id ? 'active' : '', 'data-page': id, onclick: () => setPage(id) }, [icon(id), el('span', { text: meta[0] })])
      )),
    ]),
    el('main', { class: 'main' }, [
      el('header', { class: 'topbar' }, [el('div', { class: 'top-title' }, [el('h2', { text: title }), el('p', { text: sub })])]),
      el('section', { class: 'stage' }, [renderPage()]),
    ]),
  ]);
}

function icon(id) {
  const map = { chat: '💬', affiliate: '🛒', assets: '▶', approvals: '✓' };
  return el('span', { class: 'ico', text: map[id] || '•' });
}

function renderPage() {
  if (state.page === 'chat') return renderChat();
  if (state.page === 'affiliate') return renderAffiliate();
  if (state.page === 'assets') return renderAssets();
  return renderApprovals();
}

function card(title, sub, body) {
  return el('div', { class: 'card' }, [el('h3', {}, [title, sub ? el('span', { class: 'sub', text: sub }) : null]), body]);
}

function renderChat() {
  const cap = sessionCapabilitySummary();
  const status = state.runtime.hasHermes ? 'พร้อมต่อ Hermes session' : 'ดู layout ผ่าน preview link';
  return el('div', { class: 'grid chat-grid' }, [
    card('Chat', 'NOBEL engine เดิม', el('div', { class: 'chat-window' }, [
      el('div', { class: 'thread' }, [
        el('div', { class: 'msg user', text: 'ทำ Shopee affiliate เป็น money loop แรก' }),
        el('div', { class: 'msg ai', text: 'รับครับ ผมคัดสินค้า ทำสคริปต์ และแยก asset ให้ตรวจในหน้า Asset Preview' }),
      ]),
      el('div', { class: 'session-row' }, [
        el('div', {}, [el('strong', { text: 'Session' }), el('span', { text: state.sessionId ? ` ${state.sessionId.slice(0, 14)}…` : ` ${status}` })]),
        el('button', { class: 'primary', onclick: connectSession }, [state.runtime.hasHermes ? 'ต่อ session' : 'ดู contract'])
      ]),
      el('form', { class: 'composer', onsubmit: submitChat }, [
        el('textarea', { id: 'chatInput', rows: '1', placeholder: 'พิมพ์ข้อความถึง NOBEL...' }),
        el('button', { class: 'send', type: 'submit', text: 'ส่ง' }),
      ]),
      el('p', { class: 'tiny', text: `contract: ${cap.ws} · ${cap.create} · ${cap.submit}` })
    ])),
  ]);
}

async function connectSession() {
  if (!state.runtime.hasHermes) {
    alert('Preview นี้ยังไม่ได้อยู่บน Hermes host; อ่าน docs/session-contract.md สำหรับ endpoint ที่ต้องต่อ');
    return;
  }
  try {
    const res = await state.gateway.createSession();
    if (res && res.session_id) {
      state.sessionId = res.session_id;
      saveSessionAnchor(state.sessionId);
      render();
    }
  } catch (err) {
    alert(`ต่อ session ไม่สำเร็จ: ${err.message || err}`);
  }
}

async function submitChat(event) {
  event.preventDefault();
  const input = document.getElementById('chatInput');
  const text = (input?.value || '').trim();
  if (!text) return;
  if (!state.runtime.hasHermes || !state.sessionId) {
    alert('ยังไม่มี Hermes session ใน preview นี้');
    return;
  }
  await state.gateway.submitPrompt(state.sessionId, text);
  input.value = '';
}

function renderAffiliate() {
  const selected = products[state.product];
  return el('div', { class: 'grid aff-grid' }, [
    card('Product Queue', 'คัด 1 ตัวก่อน', el('div', { class: 'queue' }, products.map((p, idx) =>
      el('button', { class: `product ${idx === state.product ? 'active' : ''}`, 'data-product': p.name, onclick: () => { state.product = idx; state.asset = idx; render(); } }, [
        el('span', { class: 'score', text: p.score }), el('h4', { text: p.name }), el('p', { text: p.note })
      ])
    ))),
    card('งานหลัก', 'ทำทีละตัว', el('div', {}, [
      el('div', { class: 'work-hero' }, [
        el('div', {}, [
          el('div', { class: 'bigline', text: `${selected.name}: ${selected.hook}` }),
          el('div', { class: 'pipeline' }, ['สินค้า', 'สคริปต์', 'Asset', 'วัดผล'].map((x, i) => el('div', { class: 'step' }, [el('b', { text: i + 1 }), el('span', { text: x })]))),
        ]),
        el('div', { class: 'preview-tile' }, [el('div', { class: 'product-shot' })])
      ]),
      el('div', { class: 'mini-table' }, [
        row('Hook', selected.hook, 'draft'),
        row('Asset', selected.assets, 'เปิดดู'),
        row('ถัดไป', 'ตรวจ script แล้วค่อยสร้าง asset จริง', 'รอ')
      ])
    ])),
  ]);
}

function row(a, b, s) {
  return el('div', { class: 'row' }, [el('div', {}, [el('strong', { text: a }), el('br'), el('span', { text: b })]), el('span', { class: 'status', text: s })]);
}

function renderAssets() {
  const selected = products[state.asset];
  const tabs = { video: 'คลิป', images: 'รูป', script: 'สคริปต์', links: 'ลิงก์' };
  return el('div', { class: 'grid asset-grid' }, [
    card('Asset Jobs', 'เลือกงาน', el('div', { class: 'asset-list' }, products.map((p, idx) =>
      el('button', { class: `asset-item ${idx === state.asset ? 'active' : ''}`, 'data-asset': p.name, onclick: () => { state.asset = idx; render(); } }, [el('strong', { text: p.name }), el('span', { text: p.assets })])
    ))),
    card('Preview', selected.name, el('div', {}, [
      el('div', { class: 'tabs', 'aria-label': 'asset tabs' }, Object.entries(tabs).map(([id, label]) =>
        el('button', { class: `tab ${state.assetTab === id ? 'active' : ''}`, 'data-tab': id, onclick: () => { state.assetTab = id; render(); } }, [label])
      )),
      renderAssetPanel(selected),
    ])),
  ]);
}

function renderAssetPanel(product) {
  if (state.assetTab === 'video') return el('div', { class: 'media-stage' }, [el('div', { class: 'video-box' }, [el('div', { class: 'play', text: '▶' })]), el('div', { class: 'foot', text: `${product.name} · video draft` })]);
  if (state.assetTab === 'images') return el('div', {}, [el('div', { class: 'film-strip' }, [1,2,3].map(() => el('div', { class: 'frame' }))) ]);
  if (state.assetTab === 'script') return el('div', { class: 'script-box' }, [`Hook: ${product.hook}`, el('br'), 'Scene 1: ปัญหาก่อนใช้', el('br'), 'Scene 2: ใช้สินค้าแล้วเห็นผล', el('br'), 'CTA: ดูลิงก์ Shopee']);
  return el('div', { class: 'side-list' }, [row('Product URL', 'รอลิงก์ affiliate จริง', 'pending'), row('Proof', 'ตรวจ claim ก่อนโพสต์', 'ok')]);
}

function renderApprovals() {
  return el('div', { class: 'grid approval-grid' }, [
    card('รอ Aoo', 'เฉพาะเรื่องจำเป็น', el('div', { class: 'side-list' }, [
      row('เลือกสินค้าแรก', products.map(p => p.name).join(' / '), 'เลือก'),
      row('ใช้ paid video/API', 'ต้องระบุ provider + งบ', 'locked'),
      row('โพสต์จริง', 'ต้องมีลิงก์ + ช่องทาง + approval', 'locked')
    ]))
  ]);
}

function render() {
  const app = document.getElementById('app');
  app.innerHTML = '';
  app.append(renderShell());
}

render();
