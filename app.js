// API Tester — build any request (method/url/headers/auth/body), send it
// through a same-origin proxy to avoid browser CORS, and save requests
// into collections persisted in localStorage.
const STORAGE_KEY = 'api-tester-collections';

const requestForm = document.getElementById('requestForm');
const requestNameEl = document.getElementById('requestName');
const methodEl = document.getElementById('method');
const urlEl = document.getElementById('url');
const authTypeEl = document.getElementById('authType');
const authValueEl = document.getElementById('authValue');
const bodyEl = document.getElementById('body');
const headersList = document.getElementById('headersList');
const addHeaderBtn = document.getElementById('addHeader');
const responseOutput = document.getElementById('responseOutput');
const responseMeta = document.getElementById('responseMeta');
const collectionsList = document.getElementById('collectionsList');
const addCollectionBtn = document.getElementById('addCollectionBtn');
const saveRequestBtn = document.getElementById('saveRequestBtn');
const submitBtn = requestForm.querySelector('button[type="submit"]');

let collections = loadCollections();
let activeRequestId = null;

function loadCollections() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(collections));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- Header rows ----------
function addHeaderRow(key = '', value = '') {
  const row = document.createElement('div');
  row.className = 'kv-row';

  const keyInput = document.createElement('input');
  keyInput.type = 'text';
  keyInput.className = 'header-key';
  keyInput.placeholder = 'Header name';
  keyInput.value = key;

  const valueInput = document.createElement('input');
  valueInput.type = 'text';
  valueInput.className = 'header-value';
  valueInput.placeholder = 'Header value';
  valueInput.value = value;

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn action-btn danger';
  removeBtn.textContent = '×';
  removeBtn.addEventListener('click', () => row.remove());

  row.append(keyInput, valueInput, removeBtn);
  headersList.appendChild(row);
}

function setHeaderRows(headers) {
  headersList.innerHTML = '';
  const entries = Object.entries(headers || {});
  if (!entries.length) {
    addHeaderRow('Content-Type', 'application/json');
    return;
  }
  entries.forEach(([k, v]) => addHeaderRow(k, v));
}

function collectHeaderRows() {
  const headers = {};
  headersList.querySelectorAll('.kv-row').forEach((row) => {
    const key = row.querySelector('.header-key').value.trim();
    const value = row.querySelector('.header-value').value;
    if (key) headers[key] = value;
  });
  return headers;
}

function buildAuthHeader() {
  const authType = authTypeEl.value;
  const authValue = authValueEl.value.trim();
  if (authType === 'basic' && authValue) return 'Basic ' + btoa(authValue + ':');
  if (authType === 'bearer' && authValue) return 'Bearer ' + authValue;
  return null;
}

// ---------- Collections sidebar ----------
function renderCollections() {
  collectionsList.innerHTML = '';

  if (!collections.length) {
    const hint = document.createElement('p');
    hint.className = 'empty-hint';
    hint.textContent = 'No collections yet. Click "+ Collection" to get started.';
    collectionsList.appendChild(hint);
    return;
  }

  collections.forEach((col) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'collection';

    const head = document.createElement('div');
    head.className = 'collection-head';

    const title = document.createElement('div');
    title.className = 'collection-head-title';
    title.textContent = col.name;

    const actions = document.createElement('div');
    actions.className = 'collection-actions';

    const renameBtn = document.createElement('button');
    renameBtn.className = 'icon-btn';
    renameBtn.title = 'Rename collection';
    renameBtn.textContent = '✎';
    renameBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const name = prompt('Collection name:', col.name);
      if (name && name.trim()) {
        col.name = name.trim();
        persist();
        renderCollections();
      }
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'icon-btn';
    deleteBtn.title = 'Delete collection';
    deleteBtn.textContent = '🗑';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!confirm(`Delete collection "${col.name}" and all its requests?`)) return;
      collections = collections.filter((c) => c.id !== col.id);
      if (col.requests.some((r) => r.id === activeRequestId)) activeRequestId = null;
      persist();
      renderCollections();
    });

    actions.append(renameBtn, deleteBtn);
    head.append(title, actions);

    const list = document.createElement('div');
    list.className = 'request-item-list';

    if (!col.requests.length) {
      const hint = document.createElement('p');
      hint.className = 'empty-hint';
      hint.textContent = 'Empty — fill in the form and click Save.';
      list.appendChild(hint);
    }

    col.requests.forEach((req) => {
      const item = document.createElement('div');
      item.className = 'request-item' + (req.id === activeRequestId ? ' active' : '');

      const label = document.createElement('div');
      label.className = 'request-item-label';

      const tag = document.createElement('span');
      tag.className = `method-tag method-${req.method}`;
      tag.textContent = req.method;

      const name = document.createElement('span');
      name.className = 'request-item-name';
      name.textContent = req.name;

      label.append(tag, name);

      const removeBtn = document.createElement('button');
      removeBtn.className = 'icon-btn';
      removeBtn.title = 'Delete request';
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        col.requests = col.requests.filter((r) => r.id !== req.id);
        if (activeRequestId === req.id) activeRequestId = null;
        persist();
        renderCollections();
      });

      item.append(label, removeBtn);
      item.addEventListener('click', () => loadRequestIntoForm(req));
      list.appendChild(item);
    });

    wrapper.append(head, list);
    collectionsList.appendChild(wrapper);
  });
}

function loadRequestIntoForm(req) {
  showLive();
  activeRequestId = req.id;
  requestNameEl.value = req.name;
  methodEl.value = req.method;
  urlEl.value = req.url;
  authTypeEl.value = req.auth?.type || 'none';
  authValueEl.value = req.auth?.value || '';
  setHeaderRows(req.headers);
  bodyEl.value = req.body || '';
  renderCollections();
}

addCollectionBtn.addEventListener('click', () => {
  const name = prompt('New collection name:');
  if (!name || !name.trim()) return;
  collections.push({ id: uid(), name: name.trim(), requests: [] });
  persist();
  renderCollections();
});

// ---------- Save request ----------
saveRequestBtn.addEventListener('click', () => {
  const name = requestNameEl.value.trim();
  const url = urlEl.value.trim();
  if (!name) {
    alert('Enter a request name first so it can be saved.');
    requestNameEl.focus();
    return;
  }
  if (!url) {
    alert('Enter the request URL.');
    urlEl.focus();
    return;
  }

  if (!collections.length) {
    collections.push({ id: uid(), name: 'Default', requests: [] });
  }

  let targetCol = collections.find((c) => c.requests.some((r) => r.id === activeRequestId));
  if (!targetCol) {
    if (collections.length === 1) {
      targetCol = collections[0];
    } else {
      const names = collections.map((c, i) => `${i + 1}. ${c.name}`).join('\n');
      const pick = prompt(`Which collection to save to?\n${names}\n\nEnter a number:`, '1');
      const idx = parseInt(pick, 10) - 1;
      if (Number.isNaN(idx) || !collections[idx]) return;
      targetCol = collections[idx];
    }
  }

  const data = {
    name,
    method: methodEl.value,
    url,
    auth: { type: authTypeEl.value, value: authValueEl.value },
    headers: collectHeaderRows(),
    body: bodyEl.value,
  };

  const existing = targetCol.requests.find((r) => r.id === activeRequestId);
  if (existing) {
    Object.assign(existing, data);
  } else {
    const req = { id: uid(), ...data };
    targetCol.requests.push(req);
    activeRequestId = req.id;
  }

  persist();
  renderCollections();
});

// ---------- Send request ----------
requestForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const method = methodEl.value;
  const url = urlEl.value.trim();
  const headers = collectHeaderRows();
  const authHeader = buildAuthHeader();
  if (authHeader) headers['Authorization'] = authHeader;
  const bodyText = bodyEl.value.trim();

  if (!url) {
    responseOutput.textContent = 'Enter the request URL.';
    return;
  }

  let body;
  if (method !== 'GET' && bodyText) {
    try {
      body = JSON.parse(bodyText);
    } catch (err) {
      responseOutput.textContent = `Invalid JSON body: ${err.message}`;
      return;
    }
  }

  responseMeta.textContent = 'Sending...';
  responseOutput.textContent = 'Sending...';
  submitBtn.disabled = true;

  try {
    const res = await fetch('/api/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, url, headers, body }),
    });

    const text = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      parsed = null;
    }

    if (parsed && typeof parsed.status !== 'undefined') {
      responseMeta.textContent = `HTTP ${parsed.status} ${parsed.statusText || ''}`.trim();
      let out = parsed.body;
      try {
        out = JSON.stringify(JSON.parse(parsed.body), null, 2);
      } catch (e) {
        // leave as raw text
      }
      responseOutput.textContent = out;
    } else {
      responseMeta.textContent = `HTTP ${res.status} ${res.statusText}`;
      responseOutput.textContent = text;
    }
  } catch (err) {
    console.error(err);
    responseMeta.textContent = 'Request failed';
    responseOutput.textContent = `Request failed: ${err.message || err}.\n\nMake sure the proxy is running (node server.js locally, or a Cloudflare Worker deployment).`;
  } finally {
    submitBtn.disabled = false;
  }
});

// The examples never receive request fields, credentials or access to the proxy.
const localMode = document.getElementById('localMode');
const liveMode = document.getElementById('liveMode');
const sampleRequest = document.getElementById('sampleRequest');
const liveRequest = document.getElementById('liveRequest');
const sampleBody = document.getElementById('sampleBody');
const listSample = document.getElementById('listSample');
const createSample = document.getElementById('createSample');
const sampleOutput = responseOutput.cloneNode(false);
const sampleMeta = responseMeta.cloneNode(false);
sampleOutput.id = 'sampleOutput';
sampleMeta.id = 'sampleMeta';
responseOutput.after(sampleOutput);
responseMeta.after(sampleMeta);

function setMode(local) {
  localMode.setAttribute('aria-pressed', local);
  liveMode.setAttribute('aria-pressed', !local);
  liveRequest.hidden = responseMeta.hidden = responseOutput.hidden = local;
  sampleRequest.hidden = sampleMeta.hidden = sampleOutput.hidden = !local;
}

function showLive() {
  setMode(false);
  listSample.setAttribute('aria-pressed', false);
  createSample.setAttribute('aria-pressed', false);
}

function displaySample(status, result) {
  sampleMeta.textContent = 'Local demo  /  ' + status;
  sampleOutput.textContent = JSON.stringify(result, null, 2);
}

function runSample() {
  if (sampleBody.disabled) {
    displaySample('200 OK', { books: [
      { id: 1, title: 'A Field Guide to Rain', author: 'R. North' },
      { id: 2, title: 'The Paper Observatory', author: 'A. Vale' }
    ], total: 2 });
  } else {
    let book;
    try { book = JSON.parse(sampleBody.value); }
    catch { return displaySample('400 Bad Request', { error: 'Invalid JSON' }); }
    if (typeof book?.title !== 'string' || !book.title.trim()) {
      return displaySample('422 Unprocessable Content', { error: 'A book title is required.' });
    }
    displaySample('201 Created', { ...book, id: 3 });
  }
  if (matchMedia('(max-width: 800px)').matches) sampleMeta.scrollIntoView({block:'center'});
}

function example(post) {
  setMode(true);
  listSample.setAttribute('aria-pressed', !post);
  createSample.setAttribute('aria-pressed', post);
  document.getElementById('sampleMethod').textContent = post ? 'POST' : 'GET';
  document.getElementById('sampleHint').textContent = post
    ? 'Edit the title and run again. Remove it to try a validation error. Changes are never saved.'
    : 'Returns two fictional books. Choose Add a book to try a JSON body.';
  sampleBody.disabled = !post;
  sampleBody.value = post ? JSON.stringify({ title: 'Letters from Orbit', author: 'J. Vega', year: 2026 }, null, 2) : '';
  sampleBody.placeholder = 'No body for this GET request.';
  runSample();
}

localMode.onclick = () => { if (sampleRequest.hidden) example(true); };
liveMode.onclick = showLive;
listSample.onclick = () => example(false);
createSample.onclick = () => example(true);
document.getElementById('restore').onclick = () => example(!sampleBody.disabled);
document.getElementById('run').onclick = runSample;
showLive();

// ---------- Init ----------
setHeaderRows(null);
renderCollections();
