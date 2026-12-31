(function(){
  // populate button-group selectors (bin levels A–N, cart levels A–J, slots 1–12)
  const letters = Array.from({length:14}, (_,i)=>String.fromCharCode(65+i)); // A–N
  const slots = Array.from({length:12}, (_,i)=>String(i+1)); // 1–12

  function buildButtonGroup(id, values){
    const group = document.getElementById(id);
    if(!group) return;
    values.forEach(v=>{
      const btn = document.createElement('div');
      btn.className = 'opt' + (v === group.dataset.value ? ' selected' : '');
      btn.textContent = v;
      btn.addEventListener('click', ()=>{
        group.dataset.value = v;
        group.querySelectorAll('.opt').forEach(o=>o.classList.remove('selected'));
        btn.classList.add('selected');
        refresh();
      });
      group.appendChild(btn);
    });
  }

  const CART_MAP_LEVELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const CART_MAP_SLOTS = slots;

  buildButtonGroup('bin-y', letters);
  buildButtonGroup('cartbin-y', CART_MAP_LEVELS);
  buildButtonGroup('cartbin-z', slots);

  // Every cart uses the same physical bins: A-1…A-12 through J-1…J-12 (10×12)

  function cartMapBins(){
    const bins = [];
    CART_MAP_LEVELS.forEach(function(level){
      CART_MAP_SLOTS.forEach(function(slot){
        bins.push({ level: level, slot: slot, label: level + '-' + slot });
      });
    });
    return bins;
  }

  function cartInVisualRange(inputId){
    const n = parseInt(document.getElementById(inputId).value, 10);
    const bounds = getTemplates().cartbin.validation.xxx;
    return Number.isInteger(n) && n >= bounds.min && n <= bounds.max;
  }

  function buildCartMap(id, onPick){
    const root = document.getElementById(id);
    if(!root) return;
    CART_MAP_LEVELS.forEach(function(level){
      const rowLabel = document.createElement('div');
      rowLabel.className = 'cart-row-label';
      rowLabel.dataset.level = level;
      rowLabel.textContent = level;
      rowLabel.setAttribute('aria-hidden', 'true');
      root.appendChild(rowLabel);
      CART_MAP_SLOTS.forEach(function(slot){
        const bin = { level: level, slot: slot, label: level + '-' + slot };
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cart-bin';
        btn.dataset.level = bin.level;
        btn.dataset.slot = bin.slot;
        btn.textContent = bin.label;
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', function(){ onPick(bin); });
        root.appendChild(btn);
      });
    });
  }

  function isMobileCartBinUi(){
    return window.matchMedia && window.matchMedia('(max-width:960px)').matches;
  }

  function paintCartMap(id, level, slot){
    const root = document.getElementById(id);
    if(!root) return;
    const mobile = isMobileCartBinUi();
    root.querySelectorAll('.cart-bin').forEach(function(btn){
      const onLevel = !mobile || btn.dataset.level === level;
      const on = btn.dataset.level === level && btn.dataset.slot === slot;
      btn.hidden = !onLevel;
      btn.classList.toggle('selected', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    root.querySelectorAll('.cart-row-label').forEach(function(label){
      label.hidden = mobile;
    });
  }

  function paintCartLevelTabs(level){
    const root = document.getElementById('cartbin-level-tabs');
    if(!root) return;
    root.querySelectorAll('.opt').forEach(function(btn){
      const on = btn.dataset.level === level;
      btn.classList.toggle('selected', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function buildCartLevelTabs(){
    const root = document.getElementById('cartbin-level-tabs');
    if(!root) return;
    CART_MAP_LEVELS.forEach(function(level){
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt';
      btn.dataset.level = level;
      btn.textContent = level;
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', function(){
        selectGroupValue('cartbin-y', level);
        refresh();
      });
      root.appendChild(btn);
    });
  }

  function syncCartMaps(){
    const binField = document.getElementById('cartbin-map-field');
    const manual = document.getElementById('cartbin-manual');
    const showBin = cartInVisualRange('cartbin-xxx');

    if(binField) binField.hidden = !showBin;
    if(manual) manual.hidden = showBin;

    const yEl = document.getElementById('cartbin-y');
    const zEl = document.getElementById('cartbin-z');
    let level = yEl && yEl.dataset.value ? yEl.dataset.value : 'A';
    let slot = zEl && zEl.dataset.value ? zEl.dataset.value : '1';

    if(showBin && (CART_MAP_LEVELS.indexOf(level) === -1 || CART_MAP_SLOTS.indexOf(String(slot)) === -1)){
      selectGroupValue('cartbin-y', 'A');
      selectGroupValue('cartbin-z', '1');
      level = 'A';
      slot = '1';
      if(!syncCartMaps.pending){
        syncCartMaps.pending = true;
        queueMicrotask(function(){
          syncCartMaps.pending = false;
          refresh();
        });
      }
    }
    paintCartMap('cartbin-map', level, slot);
    paintCartLevelTabs(level);

    const mapLabel = document.getElementById('cartbinMapLabel');
    if(mapLabel) mapLabel.textContent = level + '-' + slot;
    const mapMeta = document.getElementById('cartbinMapMeta');
    if(mapMeta) mapMeta.textContent = CART_MAP_LEVELS.length + ' shelves × ' + CART_MAP_SLOTS.length + ' slots';
    paintCartPresets();
  }

  function paintCartPresets(){
    const input = document.getElementById('cartbin-xxx');
    const root = document.getElementById('cartbinPresets');
    if(!input || !root) return;
    const current = parseInt(input.value, 10);
    const bounds = getTemplates().cartbin.validation.xxx;
    root.querySelectorAll('.cartbin-preset').forEach(function(btn){
      const value = parseInt(btn.dataset.cart, 10);
      const inRange = Number.isInteger(value) && value >= bounds.min && value <= bounds.max;
      btn.hidden = !inRange;
      btn.classList.toggle('selected', inRange && value === current);
    });
  }

  buildCartMap('cartbin-map', function(bin){
    selectGroupValue('cartbin-y', bin.level);
    selectGroupValue('cartbin-z', bin.slot);
    refresh();
  });
  buildCartLevelTabs();
  const cartbinPresets = document.getElementById('cartbinPresets');
  if(cartbinPresets){
    cartbinPresets.addEventListener('click', function(event){
      const btn = event.target.closest('.cartbin-preset');
      if(!btn) return;
      const input = document.getElementById('cartbin-xxx');
      if(!input) return;
      input.value = String(btn.dataset.cart);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  if(window.matchMedia){
    window.matchMedia('(max-width:960px)').addEventListener('change', function(){
      try { refresh(); } catch(err) { console.error('RackTag refresh failed', err); }
    });
  }

  const tabs = document.querySelectorAll('.tab, .app-nav-item');
  const panels = { bin:'panel-bin', cart:'panel-cart', cartbin:'panel-cartbin', scan:'panel-scan', qr:'panel-qr' };
  const typeLabels = { bin:'Bin', cart:'Cart', cartbin:'Cart bin', scan:'Scan', qr:'Custom' };
  let activeTab = 'qr';
  let actionAttempted = false;
  let lastIssue = 'waiting';
  let qrLabelKind = 'Custom';

  const ANALYTICS_OPT_KEY = 'racktag_analytics_opt_in';
  const ANALYTICS_SESSION_KEY = 'racktag_analytics_session';
  const THEME_KEY = 'racktag_theme';
  const THEME_META_COLORS = { dark: '#121212', light: '#23262B' };

  function resolveTheme(pref){
    if(pref === 'system'){
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    return pref === 'light' ? 'light' : 'dark';
  }

  function applyTheme(pref){
    const resolved = resolveTheme(pref);
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-theme-pref', pref);
    localStorage.setItem(THEME_KEY, pref);
    const meta = document.querySelector('meta[name="theme-color"]');
    if(meta) meta.setAttribute('content', THEME_META_COLORS[resolved]);
    const sel = document.getElementById('themeSelect');
    if(sel && sel.value !== pref) sel.value = pref;
    ['themeToggle', 'themeToggleDesktop'].forEach(function(id){
      const toggle = document.getElementById(id);
      if(!toggle) return;
      toggle.classList.toggle('is-light', resolved === 'light');
      toggle.setAttribute('aria-label', resolved === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    });
  }

  function initTheme(){
    const pref = localStorage.getItem(THEME_KEY) || document.documentElement.getAttribute('data-theme-pref') || 'dark';
    applyTheme(pref);
    const sel = document.getElementById('themeSelect');
    if(sel){
      sel.addEventListener('change', function(){
        applyTheme(sel.value);
        trackUsage('theme_change', { metadata: { theme: sel.value } });
      });
    }
    if(window.matchMedia){
      window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function(){
        if((localStorage.getItem(THEME_KEY) || 'dark') === 'system') applyTheme('system');
      });
    }
  }
  initTheme();

  const DEFAULT_TEMPLATES = {
    bin: { pattern: 'P-01-A-{xxx}-{y}-{zzzz}', validation: { xxx: { min: 101, max: 113 }, zzzz: { min: 1000, max: 1999 } } },
    cart: { pattern: 'CRT-MAN1-{xxx}', validation: { xxx: { min: 1, max: 999 } } },
    cartbin: { pattern: 'CRT-MAN1-{xxx}-{y}-{z}', validation: { xxx: { min: 1, max: 999 } } }
  };

  let orgTemplates = null;
  let usageStatus = { allowed: true, used: 0, limit: 500, plan: 'free' };

  function applyPattern(pattern, values){
    return pattern.replace(/\{(\w+)\}/g, function(_, key){ return String(values[key] ?? ''); });
  }

  function getTemplates(){
    if(!orgTemplates) return DEFAULT_TEMPLATES;
    return {
      bin: { ...DEFAULT_TEMPLATES.bin, ...orgTemplates.bin },
      cart: { ...DEFAULT_TEMPLATES.cart, ...orgTemplates.cart },
      cartbin: { ...DEFAULT_TEMPLATES.cartbin, ...orgTemplates.cartbin }
    };
  }

  async function loadOrgContext(){
    try {
      const [configRes, usageRes] = await Promise.all([
        fetch('/api/org/config'),
        fetch('/api/usage/status')
      ]);
      if(configRes.ok){
        const cfg = await configRes.json();
        orgTemplates = cfg.templates;
      }
      if(usageRes.ok) usageStatus = await usageRes.json();
      applyTemplateChrome();
      updateUsageBanner();
      try { refresh(); } catch(err) { console.error('RackTag refresh failed', err); }
    } catch(e){}
  }

  function updateUsageBanner(){
    let banner = document.getElementById('usageBanner');
    if(!banner){
      banner = document.createElement('div');
      banner.id = 'usageBanner';
      const topbar = document.querySelector('.topbar');
      if(topbar && topbar.parentNode) topbar.parentNode.insertBefore(banner, topbar.nextSibling);
    }
    banner.style.display = 'none';
    const pill = document.getElementById('proPill');
    if(pill) pill.hidden = !(usageStatus && usageStatus.plan === 'pro');
  }

  function rangeLabel(bounds){
    return bounds.min + '–' + bounds.max;
  }

  function setText(id, text){
    const el = document.getElementById(id);
    if(el) el.textContent = text;
  }

  function setBounds(id, bounds){
    const el = document.getElementById(id);
    if(!el || !bounds) return;
    el.min = String(bounds.min);
    el.max = String(bounds.max);
  }

  function applyTemplateChrome(){
    const t = getTemplates();
    setBounds('bin-xxx', t.bin.validation.xxx);
    setBounds('bin-zzzz', t.bin.validation.zzzz);
    setBounds('cart-xxx', t.cart.validation.xxx);
    setBounds('cartbin-xxx', t.cartbin.validation.xxx);
    setText('binAisleRange', rangeLabel(t.bin.validation.xxx));
    setText('binIdRange', rangeLabel(t.bin.validation.zzzz));
    setText('cartRange', rangeLabel(t.cart.validation.xxx));
    setText('cartbinRange', rangeLabel(t.cartbin.validation.xxx));
    const prefix = t.bin.pattern.split('{')[0].replace(/-+$/, '');
    setText('binZoneMeta', prefix || 'Site');
    const cartPrefix = t.cartbin.pattern.split('{')[0].replace(/-+$/, '');
    setText('cartbinPrefix', cartPrefix || 'CRT-MAN1');
  }

  function syntaxFromPattern(pattern, values){
    const parts = [];
    const re = /\{(\w+)\}/g;
    let last = 0;
    let match;
    function pushLiteral(text){
      const trimmed = text.replace(/^-+/, '').replace(/-+$/, '');
      if(trimmed) parts.push({ text: trimmed, hot: false });
    }
    while((match = re.exec(pattern))){
      pushLiteral(pattern.slice(last, match.index));
      const raw = values[match[1]];
      parts.push({ text: raw == null || raw === '' ? '—' : String(raw), hot: true });
      last = match.index + match[0].length;
    }
    pushLiteral(pattern.slice(last));
    return parts;
  }

  async function checkUsageGate(action){
    const billable = ['download_png', 'add_to_sheet', 'print_sheet'];
    if(billable.indexOf(action) === -1) return true;
    try {
      const res = await fetch('/api/usage/check', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: action })
      });
      if(res.ok) return true;
      const data = await res.json();
      alert(data.message || 'Monthly label limit reached. Visit /admin/billing to upgrade.');
      return false;
    } catch(e){
      return true;
    }
  }

  function getAnalyticsSessionId(){
    let id = localStorage.getItem(ANALYTICS_SESSION_KEY);
    if(!id){
      id = (crypto.randomUUID && crypto.randomUUID()) || (Date.now() + '-' + Math.random().toString(16).slice(2));
      localStorage.setItem(ANALYTICS_SESSION_KEY, id);
    }
    return id;
  }

  function isAnalyticsEnabled(){
    return localStorage.getItem(ANALYTICS_OPT_KEY) === '1';
  }

  function setAnalyticsEnabled(on){
    localStorage.setItem(ANALYTICS_OPT_KEY, on ? '1' : '0');
  }

  function trackUsage(eventType, details){
    const billable = eventType === 'download_png' || eventType === 'add_to_sheet' || eventType === 'print_sheet';
    if(!isAnalyticsEnabled() && !billable) return;
    const payload = {
      sessionId: getAnalyticsSessionId(),
      event: eventType,
      tab: activeTab,
      scanMode: details && details.scanMode ? details.scanMode : (typeof getScanMode === 'function' && activeTab === 'scan' ? getScanMode() : null),
      labelCode: details && details.labelCode ? details.labelCode : null,
      sheetCount: details && details.sheetCount != null ? details.sheetCount : null,
      metadata: details && details.metadata ? details.metadata : null
    };
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(function(){});
  }

  function activateTab(tabKey){
    if(!tabKey || !panels[tabKey]) return;
    const nextPanel = document.getElementById(panels[tabKey]);
    if(!nextPanel) return;

    if(activeTab === 'scan' && tabKey !== 'scan'){
      try { stopCamera(); } catch(_) {}
      try { stopSpeech(); } catch(_) {}
    }
    if(activeTab === 'qr' && tabKey !== 'qr'){
      try { cancelVoiceRecord(); } catch(_) {}
    }

    actionAttempted = false;
    document.querySelectorAll('.tab, .app-nav-item').forEach(x=>{
      const on = x.dataset.tab === tabKey;
      x.classList.toggle('active', on);
      if(x.getAttribute('role') === 'tab') x.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    Object.values(panels).forEach(id=>{
      const el = document.getElementById(id);
      if(el) el.style.display = 'none';
    });

    activeTab = tabKey;
    nextPanel.style.display = 'block';
    ['qr', 'bin', 'cart', 'cartbin', 'scan'].forEach(function(key){
      document.body.classList.toggle('tab-' + key, activeTab === key);
    });
    const addCopy = document.querySelector('#addToSheetBtn .btn-copy');
    const downloadCopy = document.querySelector('#downloadBtn .btn-copy');
    if(addCopy) addCopy.textContent = activeTab === 'cartbin' ? 'Add to sheet' : 'Add to print sheet';
    if(downloadCopy) downloadCopy.textContent = activeTab === 'cartbin' ? 'PNG' : 'Download PNG label';

    const typeLabel = document.getElementById('typeLabel');
    const tagEyebrow = document.getElementById('tagEyebrow');
    if(typeLabel) typeLabel.textContent = typeLabels[activeTab];
    if(tagEyebrow) tagEyebrow.textContent = typeLabels[activeTab];
    trackUsage('tab_change', { metadata: { tab: activeTab } });
    try { refresh(); } catch(err) { console.error('RackTag refresh failed', err); }
  }

  tabs.forEach(t=>{
    t.addEventListener('click', ()=>{
      activateTab(t.dataset.tab);
    });
  });

  function setError(fieldId, hasError){
    document.getElementById(fieldId).classList.toggle('error', hasError);
  }

  function formatNum(n){
    const v = parseInt(n, 10);
    return Number.isFinite(v) ? String(v) : '';
  }

  function normalizeCartInput(el){
    const v = parseInt(el.value, 10);
    if(Number.isFinite(v)) el.value = String(v);
  }

  function markInvalid(touchErrors, hardInvalid){
    if(!touchErrors) return;
    lastIssue = hardInvalid || actionAttempted ? 'invalid' : 'waiting';
  }

  const DIGIT_WORDS = { zero:0, oh:0, o:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9 };
  const TEEN_WORDS = { ten:10, eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19 };
  const TEN_WORDS = { twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90 };
  const LETTER_WORDS = {
    a:'A', ay:'A', alpha:'A',
    b:'B', be:'B', bee:'B', bravo:'B',
    c:'C', see:'C', sea:'C', charlie:'C',
    d:'D', dee:'D', delta:'D',
    e:'E', ee:'E', echo:'E',
    f:'F', ef:'F', eff:'F', foxtrot:'F',
    g:'G', gee:'G', golf:'G',
    h:'H', aitch:'H', haitch:'H', hotel:'H',
    i:'I', eye:'I', india:'I',
    j:'J', jay:'J', juliet:'J',
    k:'K', kay:'K', kilo:'K',
    l:'L', el:'L', ell:'L', lima:'L',
    m:'M', em:'M', mike:'M',
    n:'N', en:'N', november:'N'
  };
  const INTENT_FILLER = {
    please:1, the:1, for:1, of:1, to:1, and:1, level:1, tier:1, aisle:1, slot:1,
    number:1, id:1, position:1, location:1, code:1, qr:1, generate:1, make:1
  };

  function isNumberWord(word){
    return DIGIT_WORDS[word] != null || TEEN_WORDS[word] != null || TEN_WORDS[word] != null || word === 'hundred' || word === 'thousand';
  }

  function parsePlaceValue(words, start){
    let total = 0;
    let current = 0;
    let consumed = 0;
    let saw = false;
    for(let i = start; i < words.length; i++){
      const w = words[i];
      if(w === 'and' && saw){
        consumed++;
        continue;
      }
      if(/^\d+$/.test(w)){
        if(saw) break;
        return { value: parseInt(w, 10), consumed: 1, text: String(parseInt(w, 10)) };
      }
      if(DIGIT_WORDS[w] != null){
        if(current >= 10 && current < 20) break;
        if(current >= 20 && current % 10 !== 0) break;
        if(current >= 100 && current % 100 !== 0) break;
        if(current >= 20 && current % 10 === 0) current += DIGIT_WORDS[w];
        else if(current === 0 || current % 100 === 0) current += DIGIT_WORDS[w];
        else break;
      } else if(TEEN_WORDS[w] != null){
        if(current !== 0 && current % 100 !== 0) break;
        current += TEEN_WORDS[w];
      } else if(TEN_WORDS[w] != null){
        if(current !== 0 && current % 100 !== 0) break;
        current += TEN_WORDS[w];
      } else if(w === 'hundred'){
        current = (current || 1) * 100;
      } else if(w === 'thousand'){
        total += (current || 1) * 1000;
        current = 0;
      } else {
        break;
      }
      saw = true;
      consumed++;
    }
    if(!saw) return null;
    const value = total + current;
    return { value: value, consumed: consumed, text: String(value) };
  }

  function consumeNumber(words, start){
    if(/^\d+$/.test(words[start])){
      return { text: String(parseInt(words[start], 10)), consumed: 1 };
    }
    if(!isNumberWord(words[start])) return null;

    let end = start;
    let sawScale = false;
    let onlyDigits = true;
    while(end < words.length && (isNumberWord(words[end]) || (words[end] === 'and' && end > start))){
      if(words[end] === 'hundred' || words[end] === 'thousand') sawScale = true;
      if(words[end] !== 'and' && DIGIT_WORDS[words[end]] == null) onlyDigits = false;
      end++;
    }
    const span = words.slice(start, end).filter(function(w){ return w !== 'and'; });

    if(!sawScale && onlyDigits && span.length >= 2){
      return { text: span.map(function(w){ return String(DIGIT_WORDS[w]); }).join(''), consumed: end - start };
    }

    if(sawScale){
      const parsed = parsePlaceValue(words, start);
      if(parsed) return { text: parsed.text, consumed: parsed.consumed };
    }

    const chunks = [];
    let i = start;
    while(i < end){
      if(words[i] === 'and'){ i++; continue; }
      const parsed = parsePlaceValue(words, i);
      if(!parsed) break;
      chunks.push(parsed.text);
      i += parsed.consumed;
    }
    if(!chunks.length) return null;
    if(chunks.length === 1) return { text: chunks[0], consumed: i - start };
    const joined = chunks.join('');
    if(joined.length >= 3 && joined.length <= 4){
      return { text: joined, consumed: i - start };
    }
    const first = parsePlaceValue(words, start);
    return { text: chunks[0], consumed: first ? first.consumed : 1 };
  }

  function normalizeIntentTokens(raw){
    const words = String(raw).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const out = [];
    for(let i = 0; i < words.length; ){
      const num = consumeNumber(words, i);
      if(num){
        out.push(num.text);
        i += num.consumed;
        continue;
      }
      const word = words[i];
      if(LETTER_WORDS[word] && word.length > 1){
        out.push(LETTER_WORDS[word].toLowerCase());
      } else if(!INTENT_FILLER[word]){
        out.push(word);
      }
      i++;
    }
    return out;
  }

  function inBounds(n, bounds){
    return Number.isInteger(n) && n >= bounds.min && n <= bounds.max;
  }

  function matchPatternValues(pattern, text){
    const keys = [];
    const source = String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{(\w+)\\\}/g, function(_, key){
      keys.push(key);
      return '([A-Za-z0-9]+)';
    });
    const match = String(text).match(new RegExp('^' + source + '$', 'i'));
    if(!match) return null;
    const values = {};
    keys.forEach(function(key, idx){ values[key] = match[idx + 1]; });
    return values;
  }

  function matchExistingTemplateCode(text, templates){
    const binValues = matchPatternValues(templates.bin.pattern, text);
    if(binValues){
      const xxx = parseInt(binValues.xxx || binValues.aisle, 10);
      const y = String(binValues.y || binValues.level || '').toUpperCase();
      const zzzz = parseInt(binValues.zzzz || binValues.bin, 10);
      const v = templates.bin.validation;
      if(/^[A-N]$/.test(y) && inBounds(xxx, v.xxx) && inBounds(zzzz, v.zzzz)){
        return {
          kind: 'Bin',
          code: applyPattern(templates.bin.pattern, { xxx: xxx, y: y, zzzz: zzzz, aisle: xxx, level: y, bin: zzzz }),
          xxx: xxx, y: y, zzzz: zzzz
        };
      }
    }
    const cartBinValues = matchPatternValues(templates.cartbin.pattern, text);
    if(cartBinValues){
      const xxx = parseInt(cartBinValues.xxx || cartBinValues.cart, 10);
      const y = String(cartBinValues.y || cartBinValues.level || '').toUpperCase();
      const z = parseInt(cartBinValues.z || cartBinValues.slot, 10);
      if(inBounds(xxx, templates.cartbin.validation.xxx) && /^[A-J]$/.test(y) && z >= 1 && z <= 12){
        const cart = String(xxx);
        const slot = String(z);
        return {
          kind: 'Cart bin',
          code: applyPattern(templates.cartbin.pattern, { xxx: cart, y: y, z: slot, cart: cart, level: y, slot: slot }),
          xxx: xxx, y: y, z: z
        };
      }
    }
    const cartValues = matchPatternValues(templates.cart.pattern, text);
    if(cartValues){
      const xxx = parseInt(cartValues.xxx || cartValues.cart, 10);
      if(inBounds(xxx, templates.cart.validation.xxx)){
        const cart = String(xxx);
        return { kind: 'Cart', code: applyPattern(templates.cart.pattern, { xxx: cart, cart: cart }), xxx: xxx };
      }
    }
    return null;
  }

  function interpretCustomPayload(raw){
    const text = String(raw || '').trim();
    if(!text || /https?:\/\//i.test(text) || /^www\./i.test(text)) return null;
    const templates = getTemplates();
    const existing = matchExistingTemplateCode(text, templates);
    if(existing) return existing;
    const tokens = normalizeIntentTokens(text);
    if(!tokens.length) return null;
    const joined = tokens.join(' ');
    const hasCart = tokens.indexOf('cart') !== -1 || tokens.indexOf('cartbin') !== -1;
    const hasBinWord = tokens.indexOf('bin') !== -1 || tokens.indexOf('been') !== -1 || tokens.indexOf('ben') !== -1;

    const cartBinMatch = joined.match(/(?:^|\s)(?:cart(?:\s+bin)?|cartbin)\s+(\d{1,3})\s+([a-j])\s+(\d{1,2})(?:\s|$)/);
    if(cartBinMatch){
      const xxx = parseInt(cartBinMatch[1], 10);
      const y = cartBinMatch[2].toUpperCase();
      const z = parseInt(cartBinMatch[3], 10);
      const v = templates.cartbin.validation.xxx;
      if(!inBounds(xxx, v)) return { error: 'Cart must be between ' + v.min + ' and ' + v.max + '.' };
      if(z < 1 || z > 12) return { error: 'Cart bin slot must be between 1 and 12.' };
      const cart = String(xxx);
      const slot = String(z);
      return {
        kind: 'Cart bin',
        code: applyPattern(templates.cartbin.pattern, { xxx: cart, y: y, z: slot, cart: cart, level: y, slot: slot }),
        xxx: xxx, y: y, z: z
      };
    }

    if(!hasCart){
      const binMatch = joined.match(/(?:^|\s)(?:bin|been|ben)?\s*(\d{1,3})\s+([a-n])\s+(?:(?:bin|been|ben)\s+)?(\d{3,4})(?:\s|$)/);
      if(binMatch){
        const xxx = parseInt(binMatch[1], 10);
        const y = binMatch[2].toUpperCase();
        const zzzz = parseInt(binMatch[3], 10);
        const v = templates.bin.validation;
        const shaped = String(binMatch[1]).length === 3 && String(binMatch[3]).length === 4;
        if(hasBinWord || (shaped && inBounds(xxx, v.xxx) && inBounds(zzzz, v.zzzz))){
          if(!inBounds(xxx, v.xxx)) return { error: 'Aisle must be between ' + v.xxx.min + ' and ' + v.xxx.max + '.' };
          if(!inBounds(zzzz, v.zzzz)) return { error: 'Bin must be between ' + v.zzzz.min + ' and ' + v.zzzz.max + '.' };
          return {
            kind: 'Bin',
            code: applyPattern(templates.bin.pattern, { xxx: xxx, y: y, zzzz: zzzz, aisle: xxx, level: y, bin: zzzz }),
            xxx: xxx, y: y, zzzz: zzzz
          };
        }
      }
    }

    const cartMatch = joined.match(/(?:^|\s)cart\s+(\d{1,3})(?:\s|$)/);
    if(cartMatch && !hasBinWord){
      const xxx = parseInt(cartMatch[1], 10);
      const v = templates.cart.validation.xxx;
      if(!inBounds(xxx, v)) return { error: 'Cart must be between ' + v.min + ' and ' + v.max + '.' };
      const cart = String(xxx);
      return { kind: 'Cart', code: applyPattern(templates.cart.pattern, { xxx: cart, cart: cart }), xxx: xxx };
    }

    return null;
  }

  function setQrTemplateNote(text, isError){
    const note = document.getElementById('qrTemplateNote');
    if(!note) return;
    if(!text){
      note.hidden = true;
      note.textContent = '';
      note.classList.remove('is-error');
      return;
    }
    note.hidden = false;
    note.textContent = text;
    note.classList.toggle('is-error', !!isError);
  }

  function applyIntentToForms(intent){
    if(!intent || intent.error) return;
    if(intent.kind === 'Bin'){
      const aisle = document.getElementById('bin-xxx');
      const bin = document.getElementById('bin-zzzz');
      if(aisle) aisle.value = String(intent.xxx);
      if(bin) bin.value = String(intent.zzzz);
      selectGroupValue('bin-y', intent.y);
    } else if(intent.kind === 'Cart'){
      const cart = document.getElementById('cart-xxx');
      if(cart) cart.value = String(intent.xxx);
    } else if(intent.kind === 'Cart bin'){
      const cart = document.getElementById('cartbin-xxx');
      if(cart) cart.value = String(intent.xxx);
      selectGroupValue('cartbin-y', intent.y);
      selectGroupValue('cartbin-z', String(intent.z));
    }
  }

  function currentLabelKind(){
    if(activeTab === 'qr') return qrLabelKind || 'Custom';
    return typeLabels[activeTab] || '';
  }

  function computeCode(forTab){
    const tab = forTab || activeTab;
    const touchErrors = !forTab || forTab === activeTab;
    const templates = getTemplates();
    if(tab === 'bin'){
      const xxxRaw = document.getElementById('bin-xxx').value;
      const zzzzRaw = document.getElementById('bin-zzzz').value;
      const xxx = parseInt(xxxRaw, 10);
      const y = document.getElementById('bin-y').dataset.value;
      const zzzz = parseInt(zzzzRaw, 10);
      const v = templates.bin.validation;
      const xxxBlank = String(xxxRaw).trim() === '';
      const zzzzBlank = String(zzzzRaw).trim() === '';
      const xxxOk = Number.isInteger(xxx) && xxx >= v.xxx.min && xxx <= v.xxx.max;
      const zzzzOk = Number.isInteger(zzzz) && zzzz >= v.zzzz.min && zzzz <= v.zzzz.max;
      if(touchErrors){
        setError('bin-xxx-field', !xxxOk && (!xxxBlank || actionAttempted));
        setError('bin-zzzz-field', !zzzzOk && (!zzzzBlank || actionAttempted));
      }
      if(!xxxOk || !zzzzOk){
        markInvalid(touchErrors, (!xxxOk && !xxxBlank) || (!zzzzOk && !zzzzBlank), xxxBlank || zzzzBlank);
        return null;
      }
      if(touchErrors){
        lastIssue = 'ready';
        actionAttempted = false;
      }
      return applyPattern(templates.bin.pattern, { xxx: xxx, y: y, zzzz: zzzz, aisle: xxx, level: y, bin: zzzz });
    }
    if(tab === 'cart'){
      const raw = document.getElementById('cart-xxx').value;
      const xxx = parseInt(raw, 10);
      const v = templates.cart.validation;
      const blank = String(raw).trim() === '';
      const ok = Number.isInteger(xxx) && xxx >= v.xxx.min && xxx <= v.xxx.max;
      if(touchErrors) setError('cart-xxx-field', !ok && (!blank || actionAttempted));
      if(!ok){
        markInvalid(touchErrors, !ok && !blank, blank);
        return null;
      }
      if(touchErrors){
        lastIssue = 'ready';
        actionAttempted = false;
      }
      const cart = formatNum(xxx);
      return applyPattern(templates.cart.pattern, { xxx: cart, cart: cart });
    }
    if(tab === 'cartbin'){
      const raw = document.getElementById('cartbin-xxx').value;
      const xxx = parseInt(raw, 10);
      const y = document.getElementById('cartbin-y').dataset.value;
      const z = parseInt(document.getElementById('cartbin-z').dataset.value, 10);
      const v = templates.cartbin.validation;
      const blank = String(raw).trim() === '';
      const xxxOk = Number.isInteger(xxx) && xxx >= v.xxx.min && xxx <= v.xxx.max;
      if(touchErrors) setError('cartbin-xxx-field', !xxxOk && (!blank || actionAttempted));
      if(!xxxOk){
        markInvalid(touchErrors, !xxxOk && !blank, blank);
        return null;
      }
      if(touchErrors){
        lastIssue = 'ready';
        actionAttempted = false;
      }
      const cart = formatNum(xxx);
      const slot = formatNum(z);
      return applyPattern(templates.cartbin.pattern, { xxx: cart, y: y, z: slot, cart: cart, level: y, slot: slot });
    }
    if(tab === 'scan'){
      const raw = document.getElementById('scan-value').value;
      const val = raw.trim();
      const speakMode = typeof getScanMode === 'function' && getScanMode() === 'speak';
      const errEl = document.getElementById('scanValueError');
      if(speakMode){
        const parsed = parseHeardValue(val);
        if(touchErrors) updateSpeakParse(parsed, val);
        if(!val){
          if(touchErrors){
            if(errEl) errEl.textContent = 'Enter or speak a value.';
            setError('scan-value-field', actionAttempted);
          }
          markInvalid(touchErrors, false, true);
          return null;
        }
        if(!parsed.ok){
          if(touchErrors){
            if(errEl) errEl.textContent = parsed.error || 'Could not turn that phrase into a label.';
            setError('scan-value-field', true);
          }
          markInvalid(touchErrors, true, false);
          return null;
        }
        if(touchErrors){
          if(errEl) errEl.textContent = 'Enter or speak a value.';
          setError('scan-value-field', false);
          lastIssue = 'ready';
          actionAttempted = false;
          applyParsedFields(parsed);
        }
        return parsed.code;
      }
      const ok = val.length > 0;
      if(touchErrors){
        if(errEl) errEl.textContent = 'Enter or scan a value.';
        setError('scan-value-field', !ok && actionAttempted);
      }
      if(!ok){
        markInvalid(touchErrors, false, true);
        return null;
      }
      if(touchErrors){
        lastIssue = 'ready';
        actionAttempted = false;
      }
      return val;
    }
    if(tab === 'qr'){
      const raw = document.getElementById('qr-text').value;
      const val = raw.trim();
      const ok = val.length > 0;
      const errEl = document.querySelector('#qr-text-field .err-msg');
      if(!ok){
        qrLabelKind = 'Custom';
        if(touchErrors){
          setQrTemplateNote('');
          if(errEl) errEl.textContent = 'Enter some text to encode.';
          setError('qr-text-field', actionAttempted || raw.length > 0);
        }
        markInvalid(touchErrors, raw.length > 0, raw.trim() === '');
        return null;
      }
      const intent = interpretCustomPayload(val);
      if(intent && intent.error){
        qrLabelKind = 'Custom';
        if(touchErrors){
          setQrTemplateNote(intent.error, true);
          if(errEl) errEl.textContent = intent.error;
          setError('qr-text-field', true);
        }
        markInvalid(touchErrors, true, false);
        return null;
      }
      if(intent && intent.code){
        qrLabelKind = intent.kind;
        if(touchErrors){
          applyIntentToForms(intent);
          setQrTemplateNote(intent.kind + ' template · ' + intent.code);
          if(errEl) errEl.textContent = 'Enter some text to encode.';
          setError('qr-text-field', false);
          lastIssue = 'ready';
          actionAttempted = false;
        }
        return intent.code;
      }
      qrLabelKind = 'Custom';
      if(touchErrors){
        setQrTemplateNote('');
        if(errEl) errEl.textContent = 'Enter some text to encode.';
        setError('qr-text-field', false);
        lastIssue = 'ready';
        actionAttempted = false;
      }
      return val;
    }
  }

  function stateFor(tab){
    const code = computeCode(tab);
    if(code) return 'valid';
    if(tab === activeTab && lastIssue === 'invalid') return 'invalid';
    return 'waiting';
  }

  function renderQR(container, text, size){
    container.innerHTML = '';
    new QRCode(container, {
      text: text,
      width: size,
      height: size,
      colorDark: '#1E1E1E',
      colorLight: '#FBF7E9',
      correctLevel: QRCode.CorrectLevel.M
    });
  }

  function renderTicks(){
    const ticks = document.getElementById('ticks');
    ticks.innerHTML = '';
    for(let i=0;i<24;i++){
      const d = document.createElement('div');
      const h = (i % 5 === 0) ? 14 : 8;
      d.style.height = h + 'px';
      ticks.appendChild(d);
    }
  }
  renderTicks();

  const qrHolder = document.getElementById('qrHolder');
  const tagCode = document.getElementById('tagCode');
  const statusLine = document.getElementById('statusLine');

  function updateEncoderChrome(code){
    const qrText = document.getElementById('qr-text');
    const charCount = document.getElementById('charCount');
    const liveSync = document.getElementById('liveSync');
    const clearBtn = document.getElementById('clearPayloadBtn');
    if(!qrText) return;
    if(charCount) charCount.textContent = String(qrText.value.length);
    if(liveSync) liveSync.classList.toggle('on', activeTab === 'qr' && !!code);
    if(clearBtn) clearBtn.hidden = qrText.value.length === 0;
  }

  function padMeta(value){
    const raw = String(value == null ? '' : value);
    return /^\d+$/.test(raw) ? raw.padStart(2, '0') : raw;
  }

  function setTagMeta(visible, aLabel, aValue, bLabel, bValue, cLabel, cValue){
    const root = document.getElementById('tagMeta');
    if(!root) return;
    root.hidden = !visible;
    const pairs = [
      ['tagMetaALabel', aLabel, 'tagMetaA', aValue],
      ['tagMetaBLabel', bLabel, 'tagMetaB', bValue],
      ['tagMetaCLabel', cLabel, 'tagMetaC', cValue]
    ];
    pairs.forEach(function(pair){
      const label = document.getElementById(pair[0]);
      const value = document.getElementById(pair[2]);
      if(label) label.textContent = pair[1] || '';
      if(value) value.textContent = pair[3] || '—';
      const cell = label && label.parentElement;
      if(cell) cell.hidden = !pair[1];
    });
  }

  function updateTagMeta(){
    if(activeTab === 'cartbin'){
      const cart = document.getElementById('cartbin-xxx');
      const y = document.getElementById('cartbin-y');
      const z = document.getElementById('cartbin-z');
      setTagMeta(true, 'Cart', padMeta(cart && cart.value), 'Shelf', y && y.dataset.value, 'Slot', padMeta(z && z.dataset.value));
      return;
    }
    if(activeTab === 'bin'){
      const aisle = document.getElementById('bin-xxx');
      const y = document.getElementById('bin-y');
      const bin = document.getElementById('bin-zzzz');
      setTagMeta(true, 'Aisle', aisle && aisle.value, 'Level', y && y.dataset.value, 'Bin', bin && bin.value);
      return;
    }
    if(activeTab === 'cart'){
      const cart = document.getElementById('cart-xxx');
      setTagMeta(true, 'Cart', padMeta(cart && cart.value), '', '', '', '');
      return;
    }
    setTagMeta(false);
  }

  function paintStatus(text, kind){
    statusLine.textContent = text;
    statusLine.classList.toggle('ok', kind === 'ok');
    statusLine.classList.toggle('warn', kind === 'warn');
    const previewKicker = document.getElementById('previewKicker');
    if(previewKicker){
      previewKicker.textContent = text;
      previewKicker.classList.toggle('ok', kind === 'ok');
      previewKicker.classList.toggle('warn', kind === 'warn');
    }
    const kicker = document.getElementById('liveCodeKicker');
    const live = document.getElementById('liveCodeValue');
    if(kicker) kicker.textContent = currentLabelKind();
    if(live){
      live.textContent = kind === 'ok' ? tagCode.textContent : text;
      live.classList.toggle('is-ready', kind === 'ok');
    }
  }

  function refresh(){
    const code = computeCode();
    if(code){
      renderQR(qrHolder, code, 150);
      tagCode.textContent = code;
      paintStatus('Ready to print or save', 'ok');
    } else {
      qrHolder.innerHTML = '';
      tagCode.textContent = '—';
      if(lastIssue === 'invalid') paintStatus('Fix the highlighted field to generate a label', 'warn');
      else paintStatus('Enter a value to build a label', 'idle');
    }
    updateEncoderChrome(code);
    updateTagMeta();
    if(activeTab === 'qr'){
      const typeLabel = document.getElementById('typeLabel');
      const tagEyebrow = document.getElementById('tagEyebrow');
      const label = currentLabelKind();
      if(typeLabel) typeLabel.textContent = label;
      if(tagEyebrow) tagEyebrow.textContent = label;
    }
    renderBinSyntax();
    renderCartSyntax();
    renderCartBinSyntax();
    renderScanSyntax();
    return code;
  }

  function setFormatBadge(badgeId, titleId, subId, state){
    const badge = document.getElementById(badgeId);
    const title = document.getElementById(titleId);
    const sub = document.getElementById(subId);
    if(badge){
      badge.classList.toggle('is-valid', state === 'valid');
      badge.classList.toggle('is-invalid', state === 'invalid');
      badge.classList.toggle('is-waiting', state === 'waiting');
    }
    const copy = state === 'valid'
      ? ['Format valid', 'Verified']
      : state === 'invalid'
        ? ['Format invalid', 'Check fields']
        : ['Waiting', 'Enter a value'];
    if(title) title.textContent = copy[0];
    if(sub) sub.textContent = copy[1];
  }

  function appendSyntax(root, parts){
    root.replaceChildren();
    parts.forEach(function(part, i){
      if(i > 0){
        const node = document.createElement('span');
        node.className = 'sep';
        node.textContent = '-';
        root.appendChild(node);
      }
      const node = document.createElement(part.hot ? 'b' : 'span');
      node.textContent = part.text;
      root.appendChild(node);
    });
  }

  function renderBinSyntax(){
    const yEl = document.getElementById('bin-y');
    const y = yEl && yEl.dataset.value ? yEl.dataset.value : 'A';
    const tier = document.getElementById('binTierLabel');
    if(tier) tier.textContent = 'Level ' + y;
    const root = document.getElementById('binSyntax');
    if(!root) return;
    const xxx = document.getElementById('bin-xxx') ? document.getElementById('bin-xxx').value : '';
    const zzzz = document.getElementById('bin-zzzz') ? document.getElementById('bin-zzzz').value : '';
    const t = getTemplates();
    appendSyntax(root, syntaxFromPattern(t.bin.pattern, {
      xxx: xxx, y: y, zzzz: zzzz, aisle: xxx, level: y, bin: zzzz
    }));
    setFormatBadge('binFormatBadge', 'binFormatTitle', 'binFormatSub', stateFor('bin'));
  }

  function renderCartSyntax(){
    const root = document.getElementById('cartSyntax');
    if(!root) return;
    const xxxEl = document.getElementById('cart-xxx');
    const xxx = xxxEl ? xxxEl.value : '';
    const t = getTemplates();
    appendSyntax(root, syntaxFromPattern(t.cart.pattern, { xxx: xxx, cart: xxx }));
    setFormatBadge('cartFormatBadge', 'cartFormatTitle', 'cartFormatSub', stateFor('cart'));
  }

  const PACK_STATION_QR = 'MAN1-FC-PACK-1';

  const scanModeLabels = {
    barcode: 'Barcode',
    text: 'Read text',
    speak: 'Speak',
    pack: 'Pack QR'
  };

  function renderScanSyntax(){
    const modeLabel = document.getElementById('scanModeLabel');
    if(!modeLabel) return;
    const modeEl = document.getElementById('scan-mode');
    const mode = modeEl && modeEl.dataset.value ? modeEl.dataset.value : 'barcode';
    modeLabel.textContent = scanModeLabels[mode] || 'Barcode';
  }

  function renderCartBinSyntax(){
    const xxxEl = document.getElementById('cartbin-xxx');
    const yEl = document.getElementById('cartbin-y');
    const zEl = document.getElementById('cartbin-z');
    const xxx = xxxEl ? xxxEl.value : '';
    const y = yEl && yEl.dataset.value ? yEl.dataset.value : 'A';
    const z = zEl && zEl.dataset.value ? zEl.dataset.value : '1';
    const tier = document.getElementById('cartbinTierLabel');
    const slot = document.getElementById('cartbinSlotLabel');
    if(tier) tier.textContent = 'Level ' + y;
    if(slot) slot.textContent = 'Slot ' + z;
    syncCartMaps();
    const root = document.getElementById('cartbinSyntax');
    if(!root) return;
    const t = getTemplates();
    appendSyntax(root, syntaxFromPattern(t.cartbin.pattern, {
      xxx: xxx, y: y, z: z, cart: xxx, level: y, slot: z
    }));
    setFormatBadge('cartbinFormatBadge', 'cartbinFormatTitle', 'cartbinFormatSub', stateFor('cartbin'));
  }

  ['cart-xxx', 'cartbin-xxx'].forEach(id=>{
    const el = document.getElementById(id);
    el.addEventListener('input', ()=>{ normalizeCartInput(el); refresh(); });
    el.addEventListener('change', ()=>{ normalizeCartInput(el); refresh(); });
  });

  document.querySelectorAll('input, select, textarea').forEach(el=>{
    if(el.id === 'cart-xxx' || el.id === 'cartbin-xxx') return;
    el.addEventListener('input', refresh);
    el.addEventListener('change', refresh);
  });

  // ---- live camera barcode + text scanning ----
  const scanVideoWrap = document.getElementById('scan-video-wrap');
  const scanVideo = document.getElementById('scan-video');
  const scanReticle = document.getElementById('scan-reticle');
  const scanWordLayer = document.getElementById('scan-word-layer');
  const scanStatus = document.getElementById('scan-status');
  const scanValue = document.getElementById('scan-value');
  const scanStartBtn = document.getElementById('scanStartBtn');
  const scanStopBtn = document.getElementById('scanStopBtn');
  const scanCaptureBtn = document.getElementById('scanCaptureBtn');
  const scanPicker = document.getElementById('scan-picker');
  const scanPickerList = document.getElementById('scan-picker-list');
  const scanModeGroup = document.getElementById('scan-mode');
  const scanModeHint = document.getElementById('scan-mode-hint');

  let zxReader = null;
  let scanStream = null;
  let tesseractWorker = null;
  let ocrBusy = false;

  const scanModeHints = {
    barcode: 'Barcode mode — point at a barcode and hold steady. Works with UPC, EAN, Code 128, Code 39 and similar formats.',
    text: 'Read text mode — fill the frame with the text on screen, hold steady, then tap Scan words. For phone/computer screens, reduce glare and use max brightness.',
    speak: 'Speak mode — tap Start listening and say a payload, or a warehouse phrase such as bin 105 C 1234, cart 42, or cart 42 C 3. Confirm the text before printing.',
    pack: 'Shows the static pack station QR for MAN1-FC-PACK-1. Hold the screen up to scan it, or add the label to the print sheet.'
  };

  function renderPackStationQr(){
    const holder = document.getElementById('packStationQr');
    if(!holder) return;
    renderQR(holder, PACK_STATION_QR, 180);
  }

  function applyScanMode(mode){
    if(scanStream || zxReader) stopCamera();
    stopSpeech();
    hideScanPicker();
    clearWordBoxes();
    scanModeGroup.dataset.value = mode;
    scanModeGroup.querySelectorAll('.opt').forEach(o=>{
      o.classList.toggle('selected', o.dataset.v === mode);
    });
    if(scanModeHint) scanModeHint.textContent = scanModeHints[mode] || scanModeHints.barcode;
    const pack = mode === 'pack';
    const speak = mode === 'speak';
    const cameraBlock = document.getElementById('scan-camera-block');
    const packCard = document.getElementById('pack-station-card');
    const speakBlock = document.getElementById('speak-block');
    const valueLabel = document.getElementById('scanValueLabel');
    if(cameraBlock) cameraBlock.hidden = pack || speak;
    if(packCard) packCard.hidden = !pack;
    if(speakBlock) speakBlock.hidden = !speak;
    if(valueLabel) valueLabel.textContent = speak ? 'Heard value' : 'Scanned value';
    if(scanValue){
      scanValue.readOnly = pack;
      scanValue.placeholder = speak
        ? 'Spoken text appears here — or type a phrase or payload'
        : 'Decoded value appears here — or type it manually';
      if(pack) scanValue.value = PACK_STATION_QR;
      else if(scanValue.value.trim() === PACK_STATION_QR) scanValue.value = '';
    }
    if(pack) renderPackStationQr();
    else if(speak) setSpeakStatus('Mic is off. Listening uses the browser speech service; RackTag does not store audio.');
    else setScanStatus('Camera is off.');
    refresh();
  }

  scanModeGroup.querySelectorAll('.opt').forEach(opt=>{
    opt.addEventListener('click', ()=>{
      applyScanMode(opt.dataset.v);
    });
  });

  function getScanMode(){
    if(!scanModeGroup) return 'barcode';
    return scanModeGroup.dataset.value || 'barcode';
  }

  function setScanStatus(text, cls){
    scanStatus.textContent = text;
    scanStatus.className = 'scan-status' + (cls ? ' ' + cls : '');
    const meta = document.getElementById('scanCameraMeta');
    if(meta){
      if(scanStream || zxReader) meta.textContent = 'Live';
      else if(cls === 'success') meta.textContent = 'Captured';
      else if(cls === 'loading') meta.textContent = 'Scanning';
      else if(cls === 'fail') meta.textContent = 'Error';
      else meta.textContent = 'Idle';
    }
  }

  function parseScanCodes(text){
    return text.split(/\r?\n|\r/)
      .map(s=>s.trim())
      .filter(s=>s.length > 0);
  }

  function hideScanPicker(){
    scanPicker.style.display = 'none';
    scanPickerList.innerHTML = '';
  }

  function clearWordBoxes(){
    scanWordLayer.innerHTML = '';
    scanWordLayer.classList.remove('active');
  }

  function selectScanCode(code){
    scanValue.value = code;
    setScanStatus('Selected: ' + code, 'success');
    scanPickerList.querySelectorAll('.pick').forEach(btn=>{
      btn.classList.toggle('selected', btn.textContent === code);
    });
    trackUsage('scan_barcode', { labelCode: code, metadata: { source: 'picker' } });
    refresh();
  }

  function selectWord(text, boxEl){
    scanWordLayer.querySelectorAll('.scan-word-box').forEach(b=>b.classList.remove('selected'));
    if(boxEl) boxEl.classList.add('selected');
    scanValue.value = text;
    setScanStatus('Selected: ' + text, 'success');
    trackUsage('scan_text', { labelCode: text });
    refresh();
  }

  function showScanPicker(codes){
    scanPickerList.innerHTML = '';
    codes.forEach(code=>{
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pick';
      btn.textContent = code;
      btn.addEventListener('click', ()=> selectScanCode(code));
      scanPickerList.appendChild(btn);
    });
    scanPicker.style.display = 'block';
    setScanStatus(codes.length + ' codes found — choose one below.', 'success');
  }

  function handleScanResult(text){
    const codes = parseScanCodes(text);
    if(codes.length === 0) return;
    stopCamera();
    if(codes.length === 1){
      scanValue.value = codes[0];
      hideScanPicker();
      setScanStatus('Decoded: ' + codes[0], 'success');
      trackUsage('scan_barcode', { labelCode: codes[0], metadata: { source: 'camera' } });
      refresh();
    } else {
      showScanPicker(codes);
    }
  }

  async function terminateTesseract(){
    if(tesseractWorker){
      try{ await tesseractWorker.terminate(); }catch(e){}
      tesseractWorker = null;
    }
  }

  const OCR_TARGET_MIN_WIDTH = 1600;
  const OCR_MIN_CONFIDENCE = 8;
  const OCR_FRAME_COUNT = 3;
  const OCR_FRAME_GAP_MS = 120;

  function sleep(ms){
    return new Promise(resolve=>setTimeout(resolve, ms));
  }

  async function ensureTesseractWorker(){
    if(typeof Tesseract === 'undefined'){
      throw new Error('Text reader failed to load.');
    }
    if(!tesseractWorker){
      setScanStatus('Loading text reader (first time may take a moment)…', 'loading');
      tesseractWorker = await Tesseract.createWorker('eng');
      await tesseractWorker.setParameters({
        tessedit_pageseg_mode: '11',
        preserve_interword_spaces: '1'
      });
    }
    return tesseractWorker;
  }

  function captureVideoFrame(){
    const rect = scanVideoWrap.getBoundingClientRect();
    const vw = scanVideo.videoWidth;
    const vh = scanVideo.videoHeight;
    const aspect = rect.width / rect.height;
    let width = Math.min(vw, Math.max(Math.round(rect.width * 2), OCR_TARGET_MIN_WIDTH));
    let height = Math.round(width / aspect);
    if(height > vh){
      height = vh;
      width = Math.round(height * aspect);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const scale = Math.max(width / vw, height / vh);
    const sw = width / scale;
    const sh = height / scale;
    const sx = (vw - sw) / 2;
    const sy = (vh - sh) / 2;
    ctx.drawImage(scanVideo, sx, sy, sw, sh, 0, 0, width, height);
    return { canvas, width, height };
  }

  function preprocessForOcr(sourceCanvas){
    const width = sourceCanvas.width;
    const height = sourceCanvas.height;
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    ctx.filter = 'blur(0.8px)';
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.filter = 'none';

    const imageData = ctx.getImageData(0, 0, width, height);
    const d = imageData.data;
    const grays = new Float32Array(width * height);
    let min = 255;
    let max = 0;
    for(let i = 0, p = 0; i < d.length; i += 4, p++){
      const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      grays[p] = g;
      if(g < min) min = g;
      if(g > max) max = g;
    }
    const range = Math.max(max - min, 24);
    for(let i = 0, p = 0; i < d.length; i += 4, p++){
      let v = ((grays[p] - min) / range) * 255;
      v = v < 140 ? Math.max(0, v * 0.82) : Math.min(255, v * 1.08 + 12);
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(imageData, 0, 0);
    return out;
  }

  function normalizeOcrText(text){
    return text.replace(/\s+/g, ' ').replace(/[|]/g, 'I').trim();
  }

  function extractCodeTokens(text){
    const matches = text.match(/[A-Z]{2,}[A-Z0-9-]*|[A-Z0-9]+(?:-[A-Z0-9]+){2,}|\b\d{3,}\b/gi);
    return matches ? matches.map(s=>s.trim()).filter(Boolean) : [];
  }

  function extractOcrCandidates(data){
    const out = [];
    const seen = new Set();

    function addCandidate(text, bbox, confidence){
      const cleaned = normalizeOcrText(text);
      if(!cleaned || cleaned.length < 2 || confidence < OCR_MIN_CONFIDENCE) return;
      const key = cleaned.toUpperCase();
      if(seen.has(key)) return;
      seen.add(key);
      out.push({ text: cleaned, bbox, confidence });
    }

    (data.lines || []).forEach(line=>{
      const lineText = normalizeOcrText(line.text || '');
      if(!lineText) return;
      const tokens = extractCodeTokens(lineText);
      if(tokens.length){
        tokens.forEach(token=>addCandidate(token, line.bbox, line.confidence || 0));
      } else {
        addCandidate(lineText, line.bbox, line.confidence || 0);
      }
    });

    (data.words || []).forEach(word=>{
      addCandidate(word.text || '', word.bbox, word.confidence || 0);
    });

    return out.sort((a, b)=>b.confidence - a.confidence);
  }

  function mergeOcrCandidates(allCandidates){
    const merged = new Map();
    allCandidates.forEach(item=>{
      const key = item.text.toUpperCase();
      const prev = merged.get(key);
      if(!prev || item.confidence > prev.confidence){
        merged.set(key, item);
      }
    });
    return [...merged.values()].sort((a, b)=>b.confidence - a.confidence);
  }

  function renderWordBoxes(candidates, width, height){
    clearWordBoxes();
    let count = 0;
    candidates.forEach(item=>{
      const { x0, y0, x1, y1 } = item.bbox;
      if(x1 <= x0 || y1 <= y0) return;
      const box = document.createElement('button');
      box.type = 'button';
      box.className = 'scan-word-box';
      box.textContent = item.text;
      box.style.left = (x0 / width * 100) + '%';
      box.style.top = (y0 / height * 100) + '%';
      box.style.width = ((x1 - x0) / width * 100) + '%';
      box.style.height = ((y1 - y0) / height * 100) + '%';
      box.addEventListener('click', ()=> selectWord(item.text, box));
      scanWordLayer.appendChild(box);
      count++;
    });
    if(count > 0) scanWordLayer.classList.add('active');
    return count;
  }

  async function captureAndReadText(){
    if(ocrBusy || !scanStream) return;
    if(!scanVideo.videoWidth){
      setScanStatus('Camera is still starting — try again in a moment.', 'fail');
      return;
    }
    ocrBusy = true;
    scanCaptureBtn.disabled = true;
    clearWordBoxes();
    setScanStatus('Reading text… hold the screen steady.', 'loading');
    try{
      const worker = await ensureTesseractWorker();
      const merged = [];
      let frameSize = null;
      for(let i = 0; i < OCR_FRAME_COUNT; i++){
        const { canvas, width, height } = captureVideoFrame();
        const processed = preprocessForOcr(canvas);
        const { data } = await worker.recognize(processed);
        merged.push(...extractOcrCandidates(data));
        frameSize = { width, height };
        if(i < OCR_FRAME_COUNT - 1) await sleep(OCR_FRAME_GAP_MS);
      }
      const candidates = mergeOcrCandidates(merged);
      const count = renderWordBoxes(candidates, frameSize.width, frameSize.height);
      if(count === 0){
        setScanStatus('No readable text found — move closer, reduce glare, and try again.', 'fail');
      } else {
        setScanStatus(count + ' match' + (count === 1 ? '' : 'es') + ' found — tap a box to use it.', 'success');
      }
    }catch(err){
      setScanStatus('Text scan failed — try again or type the value manually.', 'fail');
    }finally{
      ocrBusy = false;
      scanCaptureBtn.disabled = false;
    }
  }

  function stopCamera(){
    if(zxReader){
      try{ zxReader.reset(); }catch(e){}
      zxReader = null;
    }
    if(scanStream){
      scanStream.getTracks().forEach(t=>t.stop());
      scanStream = null;
    }
    scanVideo.srcObject = null;
    scanVideoWrap.style.display = 'none';
    scanReticle.style.display = '';
    scanCaptureBtn.style.display = 'none';
    scanCaptureBtn.disabled = false;
    clearWordBoxes();
    terminateTesseract();
    scanStartBtn.disabled = false;
    scanStopBtn.disabled = true;
    ocrBusy = false;
  }

  function startBarcodeCamera(){
    if(typeof ZXing === 'undefined'){
      setScanStatus('Barcode reader failed to load — type the value manually below.', 'fail');
      return;
    }
    scanReticle.style.display = '';
    scanCaptureBtn.style.display = 'none';
    setScanStatus('Starting camera…', 'loading');

    zxReader = new ZXing.BrowserMultiFormatReader();
    zxReader.decodeFromConstraints(
      { video: { facingMode: 'environment' } },
      scanVideo,
      (result)=>{
        if(scanStream === null && scanVideo.srcObject){
          scanStream = scanVideo.srcObject;
        }
        if(result){
          handleScanResult(result.getText());
        }
      }
    ).then(()=>{
      if(scanVideo.srcObject) scanStream = scanVideo.srcObject;
      if(scanStatus.textContent === 'Starting camera…') setScanStatus('Scanning… hold the barcode inside the frame.', 'loading');
    }).catch(handleCameraError);
  }

  async function startTextCamera(){
    scanReticle.style.display = 'none';
    scanCaptureBtn.style.display = 'inline-block';
    setScanStatus('Starting camera…', 'loading');
    try{
      scanStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      scanVideo.srcObject = scanStream;
      await scanVideo.play();
      setScanStatus('Point at text and tap Scan words.', 'loading');
    }catch(err){
      handleCameraError(err);
    }
  }

  function handleCameraError(err){
    let msg = 'Could not access the camera. Type the value manually below.';
    const name = err && err.name;
    if(name === 'NotAllowedError' || name === 'SecurityError'){
      msg = 'Camera permission was blocked. If you\'re viewing this inside a chat preview, open the file directly in its own browser tab (not the embedded preview) — sandboxed previews can\'t request camera access. Otherwise check your browser\'s site permissions.';
    } else if(name === 'NotFoundError'){
      msg = 'No camera was found on this device. Type the value manually below.';
    } else if(name === 'NotReadableError'){
      msg = 'The camera is already in use by another app. Close it and try again, or type the value manually.';
    }
    setScanStatus(msg, 'fail');
    stopCamera();
  }

  function startCamera(){
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      setScanStatus('This browser/context has no camera access (often because this page is inside an embedded preview, or it isn\'t loaded over HTTPS). Open the file directly in its own tab, or type the value manually below.', 'fail');
      return;
    }
    scanStartBtn.disabled = true;
    scanStopBtn.disabled = false;
    scanVideoWrap.style.display = 'block';
    hideScanPicker();
    clearWordBoxes();

    trackUsage('camera_start', {
      metadata: { mode: getScanMode() },
      scanMode: getScanMode()
    });

    if(getScanMode() === 'text'){
      startTextCamera();
    } else {
      startBarcodeCamera();
    }
  }

  scanStartBtn.addEventListener('click', startCamera);
  scanCaptureBtn.addEventListener('click', captureAndReadText);
  scanStopBtn.addEventListener('click', ()=>{
    stopCamera();
    hideScanPicker();
    setScanStatus('Camera is off.');
  });

  const speakStartBtn = document.getElementById('speakStartBtn');
  const speakStopBtn = document.getElementById('speakStopBtn');
  const speakStatus = document.getElementById('speak-status');
  const speakParseEl = document.getElementById('speak-parse');
  let speechRec = null;
  let speechListening = false;
  let speechWanted = false;
  let speechSession = 0;
  let speechEndedAt = 0;
  let speechStartTimer = null;
  const SPEECH_RESTART_MS = 450;
  const SPEECH_START_RETRIES = 5;

  function parseHeardValue(text){
    const heard = String(text || '').trim();
    if(window.RackTagSpeech && typeof window.RackTagSpeech.parseSpeechPayload === 'function'){
      return window.RackTagSpeech.parseSpeechPayload(heard, getTemplates());
    }
    if(!heard) return { ok: false, kind: 'empty', heard: '', error: 'Enter or speak a value.' };
    return { ok: true, kind: 'custom', heard: heard, code: heard };
  }

  function applyParsedFields(parsed){
    if(!parsed || !parsed.ok || !parsed.fields) return;
    if(parsed.kind === 'bin'){
      const aisle = document.getElementById('bin-xxx');
      const binId = document.getElementById('bin-zzzz');
      if(aisle) aisle.value = String(parsed.fields.xxx);
      if(binId) binId.value = String(parsed.fields.zzzz);
      selectGroupValue('bin-y', parsed.fields.y);
    } else if(parsed.kind === 'cart'){
      const cart = document.getElementById('cart-xxx');
      if(cart) cart.value = String(parsed.fields.xxx);
    } else if(parsed.kind === 'cartbin'){
      const cart = document.getElementById('cartbin-xxx');
      if(cart) cart.value = String(parsed.fields.xxx);
      selectGroupValue('cartbin-y', parsed.fields.y);
      selectGroupValue('cartbin-z', String(parsed.fields.z));
    }
  }

  function updateSpeakParse(parsed, raw){
    if(!speakParseEl) return;
    const speakMode = getScanMode() === 'speak';
    if(!speakMode || !String(raw || '').trim()){
      speakParseEl.hidden = true;
      speakParseEl.textContent = '';
      return;
    }
    speakParseEl.hidden = false;
    if(parsed && parsed.ok && parsed.kind !== 'custom'){
      const labels = { bin: 'Bin', cart: 'Cart', cartbin: 'Cart bin' };
      speakParseEl.replaceChildren();
      const kind = document.createElement('span');
      kind.textContent = (labels[parsed.kind] || 'Label') + ' · ';
      const code = document.createElement('strong');
      code.textContent = parsed.code;
      speakParseEl.appendChild(kind);
      speakParseEl.appendChild(code);
      return;
    }
    if(parsed && !parsed.ok){
      speakParseEl.textContent = parsed.error || 'Could not turn that phrase into a label.';
      return;
    }
    speakParseEl.textContent = 'Custom QR · ' + (parsed && parsed.code ? parsed.code : raw);
  }

  function setSpeakStatus(text, cls){
    if(speakStatus){
      speakStatus.textContent = text;
      speakStatus.className = 'scan-status' + (cls ? ' ' + cls : '');
    }
    const meta = document.getElementById('speakMicMeta');
    if(meta){
      if(speechListening) meta.textContent = 'Listening';
      else if(cls === 'success') meta.textContent = 'Heard';
      else if(cls === 'loading') meta.textContent = 'Listening';
      else if(cls === 'fail') meta.textContent = 'Error';
      else meta.textContent = 'Idle';
    }
  }

  function getSpeechRecognitionCtor(){
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function clearSpeechStartTimer(){
    if(speechStartTimer){
      clearTimeout(speechStartTimer);
      speechStartTimer = null;
    }
  }

  function setSpeakControls(listening){
    if(speakStartBtn){
      speakStartBtn.disabled = !!listening;
      speakStartBtn.classList.toggle('is-listening', !!listening);
    }
    if(speakStopBtn) speakStopBtn.disabled = !listening;
  }

  function releaseSpeechRecognition(rec, onReleased){
    if(!rec){
      if(onReleased) onReleased();
      return;
    }
    let released = false;
    function finish(){
      if(released) return;
      released = true;
      speechEndedAt = Date.now();
      if(onReleased) onReleased();
    }
    rec.onresult = null;
    rec.onerror = null;
    rec.onspeechend = null;
    rec.onend = finish;
    try {
      rec.abort();
    } catch(e){
      try { rec.stop(); } catch(_){}
      finish();
      return;
    }
    setTimeout(finish, 600);
  }

  function stopSpeech(){
    speechWanted = false;
    speechSession += 1;
    speechListening = false;
    clearSpeechStartTimer();
    const rec = speechRec;
    speechRec = null;
    setSpeakControls(false);
    const meta = document.getElementById('speakMicMeta');
    if(meta && meta.textContent === 'Listening') meta.textContent = 'Idle';
    if(rec) releaseSpeechRecognition(rec);
  }

  function haltSpeechThen(next){
    clearSpeechStartTimer();
    const rec = speechRec;
    speechRec = null;
    speechListening = false;
    if(!rec){
      next();
      return;
    }
    releaseSpeechRecognition(rec, next);
  }

  function applySpeechAlternatives(alternatives){
    const list = (alternatives || []).map(function(item){ return String(item || '').trim(); }).filter(Boolean);
    if(!list.length){
      setSpeakStatus('No speech was recognized — try again or type the value.', 'fail');
      return;
    }
    const parsed = (window.RackTagSpeech && window.RackTagSpeech.parseBestAlternative)
      ? window.RackTagSpeech.parseBestAlternative(list, getTemplates())
      : parseHeardValue(list[0]);
    if(scanValue) scanValue.value = parsed.heard || list[0];
    applyParsedFields(parsed);
    if(parsed.ok && parsed.kind !== 'custom'){
      setSpeakStatus('Heard: ' + (parsed.heard || list[0]) + ' → ' + parsed.code, 'success');
    } else if(parsed.ok){
      setSpeakStatus('Heard: ' + (parsed.code || list[0]), 'success');
    } else {
      setSpeakStatus(parsed.error || 'Could not turn that phrase into a label.', 'fail');
    }
    trackUsage('speech_result', {
      labelCode: parsed.ok ? parsed.code : (parsed.heard || list[0]),
      scanMode: 'speak',
      metadata: { kind: parsed.kind || 'custom', heard: parsed.heard || list[0] }
    });
    refresh();
  }

  function handleSpeechError(event){
    const code = event && event.error;
    let msg = 'Speech recognition failed — type the value manually below.';
    if(code === 'not-allowed' || code === 'service-not-allowed'){
      msg = 'Microphone permission was blocked. Check the browser site permissions, or type the value manually.';
    } else if(code === 'audio-capture'){
      msg = 'No microphone was found on this device. Type the value manually below.';
    } else if(code === 'no-speech'){
      msg = 'No speech was heard — tap Start listening and try again.';
    } else if(code === 'network'){
      msg = 'Speech recognition needs a network connection in this browser. Type the value manually, or try again.';
    }
    if(code === 'aborted'){
      stopSpeech();
      return;
    }
    stopSpeech();
    setSpeakStatus(msg, 'fail');
  }

  function beginSpeechSession(session, attempt){
    if(!speechWanted || session !== speechSession) return;
    const Ctor = getSpeechRecognitionCtor();
    if(!Ctor){
      speechWanted = false;
      setSpeakControls(false);
      setSpeakStatus('This browser does not support speech recognition. Type the value manually below.', 'fail');
      return;
    }

    const rec = new Ctor();
    speechRec = rec;
    rec.lang = (navigator.language && navigator.language.toLowerCase().indexOf('en') === 0) ? navigator.language : 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 3;

    rec.onresult = function(event){
      if(session !== speechSession || speechRec !== rec) return;
      let interim = '';
      let finalAlts = null;
      for(let i = event.resultIndex; i < event.results.length; i++){
        const result = event.results[i];
        if(result.isFinal){
          finalAlts = [];
          for(let a = 0; a < result.length; a++) finalAlts.push(result[a].transcript);
        } else if(result[0]) {
          interim += result[0].transcript;
        }
      }
      if(interim) setSpeakStatus('Hearing: ' + interim, 'loading');
      if(finalAlts) applySpeechAlternatives(finalAlts);
    };
    rec.onerror = function(event){
      if(session !== speechSession || speechRec !== rec) return;
      handleSpeechError(event);
    };
    rec.onend = function(){
      if(session !== speechSession) return;
      const stillListening = speechListening;
      speechListening = false;
      speechWanted = false;
      if(speechRec === rec) speechRec = null;
      speechEndedAt = Date.now();
      setSpeakControls(false);
      const meta = document.getElementById('speakMicMeta');
      if(meta){
        if(speakStatus && speakStatus.classList.contains('success')) meta.textContent = 'Heard';
        else if(speakStatus && speakStatus.classList.contains('fail')) meta.textContent = 'Error';
        else meta.textContent = 'Idle';
      }
      if(stillListening && speakStatus && speakStatus.classList.contains('loading')){
        setSpeakStatus('Mic is off. Listening uses the browser speech service; RackTag does not store audio.');
      }
    };

    try {
      rec.start();
      speechListening = true;
      setSpeakControls(true);
      setSpeakStatus('Listening… say the payload or warehouse location.', 'loading');
      if(attempt === 0){
        trackUsage('mic_start', { scanMode: 'speak', metadata: { mode: 'speak' } });
      }
    } catch(err) {
      speechRec = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      if(attempt + 1 < SPEECH_START_RETRIES && speechWanted && session === speechSession){
        setSpeakStatus('Starting microphone…', 'loading');
        speechStartTimer = setTimeout(function(){
          beginSpeechSession(session, attempt + 1);
        }, SPEECH_RESTART_MS);
        return;
      }
      speechWanted = false;
      speechListening = false;
      setSpeakControls(false);
      setSpeakStatus('Could not start the microphone. Type the value manually below.', 'fail');
    }
  }

  function startSpeech(){
    const Ctor = getSpeechRecognitionCtor();
    if(!Ctor){
      setSpeakStatus('This browser does not support speech recognition. Type the value manually below.', 'fail');
      return;
    }
    speechWanted = true;
    const session = ++speechSession;
    setSpeakControls(true);
    setSpeakStatus('Starting microphone…', 'loading');
    haltSpeechThen(function(){
      if(!speechWanted || session !== speechSession) return;
      const wait = Math.max(0, SPEECH_RESTART_MS - (Date.now() - speechEndedAt));
      speechStartTimer = setTimeout(function(){
        beginSpeechSession(session, 0);
      }, wait);
    });
  }

  if(speakStartBtn) speakStartBtn.addEventListener('click', startSpeech);
  if(speakStopBtn) speakStopBtn.addEventListener('click', function(){
    stopSpeech();
    setSpeakStatus('Mic is off. Listening uses the browser speech service; RackTag does not store audio.');
  });

  // ---- composite canvas for PNG download ----
  function isMobileLabel(){
    return window.matchMedia && window.matchMedia('(max-width:960px)').matches;
  }

  function drawLabelTicks(ctx, centerX, top, count){
    const gap = 3;
    const barW = 3;
    const total = count * barW + (count - 1) * gap;
    let x = centerX - total / 2;
    ctx.fillStyle = '#1E1E1E';
    for(let i = 0; i < count; i++){
      const h = (i % 5 === 0) ? 28 : 16;
      ctx.fillRect(x, top + (28 - h), barW, h);
      x += barW + gap;
    }
  }

  function drawMobileTagCanvas(ctx, out, qrCanvas, code){
    ctx.fillStyle = '#FBF7E9';
    ctx.fillRect(0, 0, out.width, out.height);

    const kind = currentLabelKind().toUpperCase();
    ctx.font = '600 16px Oswald, sans-serif';
    const badgePadX = 14;
    const badgeW = Math.max(72, ctx.measureText(kind).width + badgePadX * 2);
    const badgeH = 28;
    const badgeX = (out.width - badgeW) / 2;
    const badgeY = 28;
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
    else ctx.rect(badgeX, badgeY, badgeW, badgeH);
    ctx.fill();
    ctx.fillStyle = '#161616';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(kind, out.width / 2, badgeY + badgeH / 2 + 1);
    ctx.textBaseline = 'alphabetic';

    if(qrCanvas){
      ctx.drawImage(qrCanvas, (out.width - 260) / 2, 76, 260, 260);
    }

    ctx.fillStyle = '#1E1E1E';
    ctx.font = '700 22px "IBM Plex Mono", monospace';
    wrapText(ctx, code, out.width / 2, 372, 400, 26);
    drawLabelTicks(ctx, out.width / 2, 430, 24);
  }

  function drawDesktopTagCanvas(ctx, out, qrCanvas, code){
    ctx.fillStyle = '#FBF7E9';
    ctx.fillRect(0,0,out.width,out.height);
    ctx.setLineDash([8,6]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1E1E1E';
    ctx.strokeRect(10,10,out.width-20,out.height-20);
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(34,34,10,0,Math.PI*2);
    ctx.fillStyle = '#3A3F46';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FBF7E9';
    ctx.stroke();

    ctx.fillStyle = '#B8410E';
    ctx.font = '600 16px Oswald, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(currentLabelKind().toUpperCase(), out.width/2, 55);

    if(qrCanvas){
      ctx.drawImage(qrCanvas, (out.width-260)/2, 75, 260, 260);
    }

    ctx.fillStyle = '#1E1E1E';
    ctx.font = '600 22px "IBM Plex Mono", monospace';
    wrapText(ctx, code, out.width/2, 380, 360, 26);
  }

  function buildTagCanvas(code, callback){
    const tmp = document.createElement('div');
    tmp.style.position='fixed'; tmp.style.left='-9999px';
    document.body.appendChild(tmp);
    new QRCode(tmp, { text: code, width: 260, height: 260, colorDark:'#1E1E1E', colorLight:'#FBF7E9', correctLevel: QRCode.CorrectLevel.M });

    setTimeout(()=>{
      const qrCanvas = tmp.querySelector('canvas');
      const out = document.createElement('canvas');
      const mobile = isMobileLabel();
      out.width = mobile ? 460 : 420;
      out.height = mobile ? 508 : 540;
      const ctx = out.getContext('2d');
      if(mobile) drawMobileTagCanvas(ctx, out, qrCanvas, code);
      else drawDesktopTagCanvas(ctx, out, qrCanvas, code);

      document.body.removeChild(tmp);
      callback(out);
    }, 60);
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight){
    const words = String(text).trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';

    function fits(candidate){
      return ctx.measureText(candidate).width <= maxWidth;
    }

    function pushToken(token){
      const next = line ? line + (line.endsWith('-') ? '' : ' ') + token : token;
      if(!line || fits(next)){
        line = next;
        return;
      }
      lines.push(line);
      line = token;
    }

    words.forEach((word)=>{
      if(fits(word) || word.indexOf('-') === -1){
        if(!fits(word) && word.length > 1){
          if(line){ lines.push(line); line = ''; }
          let chunk = '';
          word.split('').forEach((ch)=>{
            const test = chunk + ch;
            if(chunk && !fits(test)){
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk = test;
            }
          });
          line = chunk;
          return;
        }
        pushToken(word);
        return;
      }
      const parts = word.split('-');
      parts.forEach((part, i)=>{
        pushToken(i < parts.length - 1 ? part + '-' : part);
      });
    });
    if(line) lines.push(line);
    const startY = y - ((lines.length-1)*lineHeight)/2;
    lines.forEach((l,i)=> ctx.fillText(l, x, startY + i*lineHeight));
  }

  document.getElementById('downloadBtn').addEventListener('click', async ()=>{
    actionAttempted = true;
    const code = refresh();
    if(!code) return;
    if(!(await checkUsageGate('download_png'))) return;
    trackUsage('download_png', { labelCode: code });
    buildTagCanvas(code, (canvas)=>{
      const a = document.createElement('a');
      a.download = code + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    });
  });

  // ---- batch print sheet ----
  const sheet = [];
  const sheetGrid = document.getElementById('sheetGrid');
  const sheetEmpty = document.getElementById('sheetEmpty');
  const sheetCount = document.getElementById('sheetCount');
  const printSheetEl = document.getElementById('printSheet');
  const SAVED_SHEETS_KEY = 'racktag-saved-sheets';
  const MAX_SAVED_SHEETS = 50;
  const MAX_SHEET_NAME = 60;
  const saveSheetBtn = document.getElementById('saveSheetBtn');
  const sheetSavePanel = document.getElementById('sheetSavePanel');
  const sheetSaveName = document.getElementById('sheetSaveName');
  const sheetSaveLabel = document.getElementById('sheetSaveLabel');
  const sheetSaveHint = document.getElementById('sheetSaveHint');
  const sheetSaveConfirm = document.getElementById('sheetSaveConfirm');
  const sheetConfirm = document.getElementById('sheetConfirm');
  const sheetConfirmText = document.getElementById('sheetConfirmText');
  const sheetConfirmOk = document.getElementById('sheetConfirmOk');
  const savedSheetsEmpty = document.getElementById('savedSheetsEmpty');
  const savedSheetsList = document.getElementById('savedSheetsList');
  let savedSheets = loadSavedSheets();
  let sheetEditorMode = 'save';
  let renamingSheetId = null;
  let pendingSheetAction = null;

  function newSheetId(){
    return (crypto.randomUUID && crypto.randomUUID()) || (Date.now() + '-' + Math.random().toString(16).slice(2));
  }

  function snapshotSheetItems(items){
    const seen = {};
    const out = [];
    (items || []).forEach(item=>{
      if(!item) return;
      const code = String(item.code || '').trim();
      if(!code || seen[code]) return;
      seen[code] = true;
      out.push({ code: code, type: item.type || 'qr' });
    });
    return out;
  }

  function normalizeSavedSheet(raw){
    if(!raw || typeof raw !== 'object') return null;
    const name = String(raw.name || '').trim().slice(0, MAX_SHEET_NAME);
    const items = snapshotSheetItems(raw.items);
    if(!name || items.length === 0) return null;
    return {
      id: String(raw.id || newSheetId()),
      name: name,
      items: items,
      updatedAt: Number(raw.updatedAt) || Date.now()
    };
  }

  function loadSavedSheets(){
    try {
      const raw = localStorage.getItem(SAVED_SHEETS_KEY);
      if(!raw) return [];
      const parsed = JSON.parse(raw);
      if(!Array.isArray(parsed)) return [];
      const out = [];
      const seenIds = {};
      parsed.forEach(entry=>{
        const sheetEntry = normalizeSavedSheet(entry);
        if(!sheetEntry || seenIds[sheetEntry.id]) return;
        seenIds[sheetEntry.id] = true;
        out.push(sheetEntry);
      });
      return out.slice(0, MAX_SAVED_SHEETS);
    } catch(e){
      return [];
    }
  }

  function persistSavedSheets(){
    try {
      localStorage.setItem(SAVED_SHEETS_KEY, JSON.stringify(savedSheets));
      return true;
    } catch(e){
      paintStatus('Could not save sheets on this device', 'warn');
      return false;
    }
  }

  function findSavedSheetByName(name, exceptId){
    const needle = String(name || '').trim().toLowerCase();
    return savedSheets.find(entry=> entry.id !== exceptId && entry.name.toLowerCase() === needle) || null;
  }

  function findSavedSheetById(id){
    return savedSheets.find(entry=> entry.id === id) || null;
  }

  function hideSheetSavePanel(){
    if(sheetSavePanel) sheetSavePanel.hidden = true;
    if(sheetSaveHint){
      sheetSaveHint.hidden = true;
      sheetSaveHint.textContent = '';
    }
    sheetEditorMode = 'save';
    renamingSheetId = null;
  }

  function hideSheetConfirm(){
    if(sheetConfirm) sheetConfirm.hidden = true;
    pendingSheetAction = null;
  }

  function showSheetSaveHint(text){
    if(!sheetSaveHint) return;
    sheetSaveHint.hidden = !text;
    sheetSaveHint.textContent = text || '';
  }

  function openSheetSavePanel(mode, sheetId){
    hideSheetConfirm();
    sheetEditorMode = mode === 'rename' ? 'rename' : 'save';
    renamingSheetId = sheetEditorMode === 'rename' ? sheetId : null;
    if(sheetSaveLabel) sheetSaveLabel.textContent = sheetEditorMode === 'rename' ? 'Rename sheet' : 'Sheet name';
    if(sheetSaveConfirm) sheetSaveConfirm.textContent = sheetEditorMode === 'rename' ? 'Rename' : 'Save sheet';
    const existing = sheetEditorMode === 'rename' ? findSavedSheetById(sheetId) : null;
    if(sheetSaveName){
      sheetSaveName.value = existing ? existing.name : '';
    }
    showSheetSaveHint('');
    if(sheetSavePanel) sheetSavePanel.hidden = false;
    if(sheetSaveName){
      sheetSaveName.focus();
      sheetSaveName.select();
    }
  }

  function openSheetConfirm(action){
    hideSheetSavePanel();
    pendingSheetAction = action;
    if(sheetConfirmText) sheetConfirmText.textContent = action.message;
    if(sheetConfirmOk) sheetConfirmOk.textContent = action.okLabel || 'Confirm';
    if(sheetConfirm) sheetConfirm.hidden = false;
  }

  function renderSavedSheets(){
    if(!savedSheetsList || !savedSheetsEmpty) return;
    savedSheetsList.innerHTML = '';
    savedSheetsEmpty.hidden = savedSheets.length > 0;
    savedSheets
      .slice()
      .sort((a,b)=> (b.updatedAt || 0) - (a.updatedAt || 0))
      .forEach(entry=>{
        const row = document.createElement('div');
        row.className = 'saved-sheet-row';
        const copy = document.createElement('div');
        copy.className = 'saved-sheet-copy';
        const nameEl = document.createElement('div');
        nameEl.className = 'saved-sheet-name';
        nameEl.textContent = entry.name;
        const meta = document.createElement('div');
        meta.className = 'saved-sheet-meta';
        meta.textContent = entry.items.length + (entry.items.length === 1 ? ' label' : ' labels');
        copy.appendChild(nameEl);
        copy.appendChild(meta);
        const actions = document.createElement('div');
        actions.className = 'saved-sheet-actions';
        [['Open', 'open'], ['Rename', 'rename'], ['Delete', 'delete']].forEach(([label, action])=>{
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn secondary saved-sheet-btn';
          btn.dataset.sheetId = entry.id;
          btn.dataset.sheetAction = action;
          btn.textContent = label;
          actions.appendChild(btn);
        });
        row.appendChild(copy);
        row.appendChild(actions);
        savedSheetsList.appendChild(row);
      });
  }

  function applyOpenedSheet(entry){
    sheet.length = 0;
    snapshotSheetItems(entry.items).forEach(item=> sheet.push(item));
    hideSheetConfirm();
    hideSheetSavePanel();
    renderSheet();
    paintStatus('Opened saved sheet "' + entry.name + '"', 'ok');
  }

  function commitSavedSheet(name, overwriteId){
    const items = snapshotSheetItems(sheet);
    if(items.length === 0){
      paintStatus('Add a label before saving', 'warn');
      return;
    }
    if(overwriteId){
      const existing = findSavedSheetById(overwriteId);
      if(!existing) return;
      existing.name = name;
      existing.items = items;
      existing.updatedAt = Date.now();
    } else {
      if(savedSheets.length >= MAX_SAVED_SHEETS){
        paintStatus('Saved sheet limit reached. Delete one to save another.', 'warn');
        return;
      }
      savedSheets.push({
        id: newSheetId(),
        name: name,
        items: items,
        updatedAt: Date.now()
      });
    }
    if(!persistSavedSheets()) return;
    hideSheetSavePanel();
    hideSheetConfirm();
    renderSavedSheets();
    paintStatus(overwriteId ? 'Updated saved sheet "' + name + '"' : 'Saved sheet "' + name + '"', 'ok');
  }

  function commitRename(name, sheetId){
    const existing = findSavedSheetById(sheetId);
    if(!existing) return;
    existing.name = name;
    existing.updatedAt = Date.now();
    if(!persistSavedSheets()) return;
    hideSheetSavePanel();
    hideSheetConfirm();
    renderSavedSheets();
    paintStatus('Renamed sheet to "' + name + '"', 'ok');
  }

  function renderSheet(){
    sheetGrid.innerHTML = '';
    sheetCount.textContent = sheet.length;
    const printBtn = document.getElementById('printBtn');
    if(printBtn){
      printBtn.disabled = sheet.length === 0;
      printBtn.title = sheet.length === 0 ? 'Add a label before printing' : 'Print sheet';
    }
    if(saveSheetBtn){
      saveSheetBtn.disabled = sheet.length === 0;
      saveSheetBtn.title = sheet.length === 0 ? 'Add a label before saving' : 'Save print sheet';
    }
    if(sheet.length === 0){
      sheetGrid.appendChild(sheetEmpty);
      printSheetEl.innerHTML = '';
      return;
    }
    sheet.forEach((item, idx)=>{
      const div = document.createElement('div');
      div.className = 'sheet-item' + (idx === sheet.length - 1 ? ' is-new' : '');
      const typeChip = document.createElement('span');
      typeChip.className = 'sheet-type';
      typeChip.textContent = (typeLabels[item.type] || 'Label');
      div.appendChild(typeChip);
      const top = document.createElement('div');
      top.className = 'sheet-chip-top';
      const index = document.createElement('span');
      index.className = 'sheet-index';
      index.textContent = '#' + String(idx + 1).padStart(2, '0');
      top.appendChild(index);
      if(idx === sheet.length - 1){
        const badge = document.createElement('span');
        badge.className = 'sheet-new';
        badge.textContent = 'NEW';
        top.appendChild(badge);
      }
      div.appendChild(top);
      const holder = document.createElement('div');
      holder.className = 'sheet-qr';
      div.appendChild(holder);
      const codeEl = document.createElement('div');
      codeEl.className = 'code';
      codeEl.textContent = item.code;
      const rm = document.createElement('button');
      rm.className = 'remove';
      rm.type = 'button';
      rm.setAttribute('aria-label', 'Remove ' + item.code);
      rm.textContent = '×';
      rm.addEventListener('click', ()=>{ sheet.splice(idx,1); renderSheet(); });
      div.appendChild(rm);
      div.appendChild(codeEl);
      sheetGrid.appendChild(div);
      renderQR(holder, item.code, 100);
    });

    // build hidden print layout
    printSheetEl.innerHTML = '';
    sheet.forEach(item=>{
      const cell = document.createElement('div');
      cell.className = 'print-tag';
      const eyebrow = document.createElement('div');
      eyebrow.className = 'eyebrow';
      eyebrow.textContent = typeLabels[item.type] || currentLabelKind();
      cell.appendChild(eyebrow);
      const holder = document.createElement('div');
      cell.appendChild(holder);
      const codeEl = document.createElement('div');
      codeEl.className = 'code';
      codeEl.textContent = item.code;
      cell.appendChild(codeEl);
      const ticks = document.createElement('div');
      ticks.className = 'ticks';
      for(let i=0;i<24;i++){
        const d = document.createElement('div');
        d.style.height = ((i % 5 === 0) ? 14 : 8) + 'px';
        ticks.appendChild(d);
      }
      cell.appendChild(ticks);
      printSheetEl.appendChild(cell);
      renderQR(holder, item.code, 110);
    });
  }

  document.getElementById('addToSheetBtn').addEventListener('click', async ()=>{
    actionAttempted = true;
    const code = refresh();
    if(!code) return;
    if(sheet.some(s=>s.code===code)){
      paintStatus('Already on the sheet', 'warn');
      return;
    }
    if(!(await checkUsageGate('add_to_sheet'))) return;
    sheet.push({ code, type: activeTab });
    trackUsage('add_to_sheet', { labelCode: code, sheetCount: sheet.length });
    renderSheet();
  });

  document.getElementById('clearSheetBtn').addEventListener('click', ()=>{
    sheet.length = 0;
    trackUsage('clear_sheet', { sheetCount: 0 });
    renderSheet();
  });

  document.getElementById('printBtn').addEventListener('click', async ()=>{
    if(sheet.length === 0){
      paintStatus('Add a label before printing', 'warn');
      return;
    }
    if(!(await checkUsageGate('print_sheet'))) return;
    trackUsage('print_sheet', { sheetCount: sheet.length });
    window.print();
  });

  if(saveSheetBtn){
    saveSheetBtn.addEventListener('click', ()=>{
      if(sheet.length === 0){
        paintStatus('Add a label before saving', 'warn');
        return;
      }
      openSheetSavePanel('save');
    });
  }

  const sheetSaveCancel = document.getElementById('sheetSaveCancel');
  if(sheetSaveCancel){
    sheetSaveCancel.addEventListener('click', hideSheetSavePanel);
  }

  if(sheetSaveConfirm){
    sheetSaveConfirm.addEventListener('click', ()=>{
      const name = String(sheetSaveName && sheetSaveName.value || '').trim().slice(0, MAX_SHEET_NAME);
      if(!name){
        showSheetSaveHint('Enter a sheet name');
        if(sheetSaveName) sheetSaveName.focus();
        return;
      }
      if(sheetEditorMode === 'rename'){
        const collision = findSavedSheetByName(name, renamingSheetId);
        if(collision){
          showSheetSaveHint('A sheet with that name already exists');
          return;
        }
        commitRename(name, renamingSheetId);
        return;
      }
      if(sheet.length === 0){
        paintStatus('Add a label before saving', 'warn');
        hideSheetSavePanel();
        return;
      }
      const existing = findSavedSheetByName(name);
      if(existing){
        openSheetConfirm({
          type: 'overwrite',
          name: name,
          sheetId: existing.id,
          message: 'A sheet named "' + existing.name + '" already exists. Overwrite it?',
          okLabel: 'Overwrite'
        });
        return;
      }
      commitSavedSheet(name);
    });
  }

  if(sheetSaveName){
    sheetSaveName.addEventListener('keydown', (event)=>{
      if(event.key === 'Enter'){
        event.preventDefault();
        if(sheetSaveConfirm) sheetSaveConfirm.click();
      } else if(event.key === 'Escape'){
        hideSheetSavePanel();
      }
    });
  }

  const sheetConfirmCancel = document.getElementById('sheetConfirmCancel');
  if(sheetConfirmCancel){
    sheetConfirmCancel.addEventListener('click', hideSheetConfirm);
  }

  if(sheetConfirmOk){
    sheetConfirmOk.addEventListener('click', ()=>{
      const action = pendingSheetAction;
      if(!action) return;
      if(action.type === 'open'){
        const entry = findSavedSheetById(action.sheetId);
        if(entry) applyOpenedSheet(entry);
        else hideSheetConfirm();
        return;
      }
      if(action.type === 'overwrite'){
        commitSavedSheet(action.name, action.sheetId);
        return;
      }
      if(action.type === 'delete'){
        savedSheets = savedSheets.filter(entry=> entry.id !== action.sheetId);
        persistSavedSheets();
        hideSheetConfirm();
        renderSavedSheets();
        paintStatus('Deleted saved sheet', 'ok');
      }
    });
  }

  if(savedSheetsList){
    savedSheetsList.addEventListener('click', (event)=>{
      const btn = event.target.closest('[data-sheet-action]');
      if(!btn) return;
      const entry = findSavedSheetById(btn.dataset.sheetId);
      if(!entry) return;
      const action = btn.dataset.sheetAction;
      if(action === 'open'){
        if(sheet.length > 0){
          openSheetConfirm({
            type: 'open',
            sheetId: entry.id,
            message: 'Replace the current print sheet with "' + entry.name + '"?',
            okLabel: 'Replace'
          });
          return;
        }
        applyOpenedSheet(entry);
        return;
      }
      if(action === 'rename'){
        openSheetSavePanel('rename', entry.id);
        return;
      }
      if(action === 'delete'){
        openSheetConfirm({
          type: 'delete',
          sheetId: entry.id,
          message: 'Delete saved sheet "' + entry.name + '"?',
          okLabel: 'Delete'
        });
      }
    });
  }

  renderSheet();
  renderSavedSheets();

  function setPayload(value){
    const qrText = document.getElementById('qr-text');
    qrText.value = value;
    qrText.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const clearPayloadBtn = document.getElementById('clearPayloadBtn');
  if(clearPayloadBtn){
    clearPayloadBtn.addEventListener('click', ()=>{
      setPayload('');
      clearVoiceClip();
    });
  }

  const VOICE_MIN_MS = 400;
  const VOICE_MAX_MS = 20000;
  const VOICE_BAR_COUNT = 16;
  let voiceHolding = false;
  let voiceStarting = false;
  let voiceFinishing = false;
  let voiceStartedAt = 0;
  let voiceStream = null;
  let voiceRecorder = null;
  let voiceChunks = [];
  let voiceTimer = null;
  let voiceMaxTimer = null;
  let voiceRaf = 0;
  let voiceAudioCtx = null;
  let voiceAnalyser = null;
  let voiceSpeech = null;
  let voiceFinalText = '';
  let voiceLiveText = '';
  let voiceClipUrl = '';
  let voiceMimeType = '';

  function voiceEls(){
    return {
      composer: document.getElementById('payloadComposer'),
      wrap: document.getElementById('payloadWrap'),
      mic: document.getElementById('voiceMicBtn'),
      hud: document.getElementById('voiceHud'),
      time: document.getElementById('voiceHudTime'),
      bars: document.getElementById('voiceHudBars'),
      copy: document.getElementById('voiceHudCopy'),
      status: document.getElementById('voiceStatus'),
      clip: document.getElementById('voiceClip'),
      clipPlay: document.getElementById('voiceClipPlay'),
      clipMeta: document.getElementById('voiceClipMeta'),
      clipAudio: document.getElementById('voiceClipAudio')
    };
  }

  function setVoiceStatus(text, isError){
    const status = document.getElementById('voiceStatus');
    if(!status) return;
    if(!text){
      status.hidden = true;
      status.textContent = '';
      status.classList.remove('is-error');
      return;
    }
    status.hidden = false;
    status.textContent = text;
    status.classList.toggle('is-error', !!isError);
  }

  function formatVoiceTime(ms){
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60);
    const s = String(total % 60).padStart(2, '0');
    return m + ':' + s;
  }

  function pickVoiceMimeType(){
    if(!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
    for(let i=0;i<types.length;i++){
      if(MediaRecorder.isTypeSupported(types[i])) return types[i];
    }
    return '';
  }

  function ensureVoiceBars(){
    const bars = document.getElementById('voiceHudBars');
    if(!bars || bars.childElementCount) return;
    for(let i=0;i<VOICE_BAR_COUNT;i++){
      bars.appendChild(document.createElement('i'));
    }
  }

  function paintVoiceBars(level){
    const bars = document.getElementById('voiceHudBars');
    if(!bars) return;
    const nodes = bars.children;
    const amp = Math.max(0.12, Math.min(1, level));
    for(let i=0;i<nodes.length;i++){
      const wave = 0.35 + 0.65 * Math.abs(Math.sin((Date.now() / 90) + i * 0.55));
      const h = 5 + Math.round(16 * amp * wave);
      nodes[i].style.height = h + 'px';
    }
  }

  function stopVoiceMeter(){
    if(voiceRaf){
      cancelAnimationFrame(voiceRaf);
      voiceRaf = 0;
    }
    if(voiceAudioCtx){
      try { voiceAudioCtx.close(); } catch(_) {}
      voiceAudioCtx = null;
    }
    voiceAnalyser = null;
  }

  function startVoiceMeter(stream){
    stopVoiceMeter();
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if(!Ctx) return;
    try{
      voiceAudioCtx = new Ctx();
      const source = voiceAudioCtx.createMediaStreamSource(stream);
      voiceAnalyser = voiceAudioCtx.createAnalyser();
      voiceAnalyser.fftSize = 64;
      source.connect(voiceAnalyser);
      const data = new Uint8Array(voiceAnalyser.frequencyBinCount);
      const tick = function(){
        if(!voiceAnalyser) return;
        voiceAnalyser.getByteFrequencyData(data);
        let sum = 0;
        for(let i=0;i<data.length;i++) sum += data[i];
        paintVoiceBars(sum / (data.length * 180));
        voiceRaf = requestAnimationFrame(tick);
      };
      tick();
    }catch(_){}
  }

  function stopVoiceTracks(){
    if(voiceStream){
      voiceStream.getTracks().forEach(function(track){ track.stop(); });
      voiceStream = null;
    }
  }

  function stopVoiceSpeech(){
    if(!voiceSpeech) return;
    const rec = voiceSpeech;
    voiceSpeech = null;
    try { rec.onend = null; rec.stop(); } catch(_) {}
  }

  function startVoiceSpeech(){
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!Ctor) return;
    try{
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = navigator.language || 'en-US';
      rec.onresult = function(event){
        let interim = '';
        for(let i=event.resultIndex;i<event.results.length;i++){
          const piece = (event.results[i][0] && event.results[i][0].transcript) || '';
          if(event.results[i].isFinal){
            voiceFinalText = (voiceFinalText + ' ' + piece).replace(/\s+/g, ' ').trim();
          } else {
            interim += piece;
          }
        }
        voiceLiveText = (voiceFinalText + ' ' + interim).replace(/\s+/g, ' ').trim();
        const copy = document.getElementById('voiceHudCopy');
        if(copy) copy.textContent = voiceLiveText || 'Release to generate QR';
      };
      rec.onerror = function(){};
      rec.onend = function(){
        if(voiceHolding && voiceSpeech === rec){
          try { rec.start(); } catch(_) {}
        }
      };
      rec.start();
      voiceSpeech = rec;
    }catch(_){
      voiceSpeech = null;
    }
  }

  function waitForSpeechEnd(){
    return new Promise(function(resolve){
      const rec = voiceSpeech;
      if(!rec){
        resolve();
        return;
      }
      let done = false;
      const finish = function(){
        if(done) return;
        done = true;
        resolve();
      };
      rec.onend = finish;
      try { rec.stop(); } catch(_) { finish(); }
      setTimeout(finish, 900);
    }).then(function(){
      voiceSpeech = null;
    });
  }

  function setVoiceUi(recording){
    const els = voiceEls();
    if(els.composer) els.composer.classList.toggle('is-recording', recording);
    if(els.mic){
      els.mic.classList.toggle('is-recording', recording);
      els.mic.setAttribute('aria-pressed', recording ? 'true' : 'false');
    }
    if(els.hud) els.hud.hidden = !recording;
    if(els.wrap) els.wrap.hidden = recording;
    if(els.clip && recording) els.clip.hidden = true;
    if(els.clip && !recording && voiceClipUrl) els.clip.hidden = false;
    if(recording){
      ensureVoiceBars();
      if(els.time) els.time.textContent = '0:00';
      if(els.copy) els.copy.textContent = 'Release to generate QR';
    }
  }

  function clearVoiceClip(){
    const els = voiceEls();
    if(els.clipAudio){
      try { els.clipAudio.pause(); } catch(_) {}
      els.clipAudio.removeAttribute('src');
      els.clipAudio.load();
    }
    if(voiceClipUrl){
      URL.revokeObjectURL(voiceClipUrl);
      voiceClipUrl = '';
    }
    if(els.clip) els.clip.hidden = true;
    const playIcon = els.clipPlay && els.clipPlay.querySelector('.voice-clip-play-icon');
    const pauseIcon = els.clipPlay && els.clipPlay.querySelector('.voice-clip-pause-icon');
    if(playIcon) playIcon.hidden = false;
    if(pauseIcon) pauseIcon.hidden = true;
  }

  function showVoiceClip(blob, durationMs){
    const els = voiceEls();
    if(!els.clip || !els.clipAudio || !blob) return;
    clearVoiceClip();
    voiceClipUrl = URL.createObjectURL(blob);
    els.clipAudio.src = voiceClipUrl;
    if(els.clipMeta) els.clipMeta.textContent = 'Voice note · ' + formatVoiceTime(durationMs);
    els.clip.hidden = false;
  }

  function resetVoiceSession(){
    voiceHolding = false;
    voiceStarting = false;
    voiceFinishing = false;
    if(voiceTimer){ clearInterval(voiceTimer); voiceTimer = null; }
    if(voiceMaxTimer){ clearTimeout(voiceMaxTimer); voiceMaxTimer = null; }
    stopVoiceMeter();
    stopVoiceSpeech();
    if(voiceRecorder && voiceRecorder.state !== 'inactive'){
      try { voiceRecorder.stop(); } catch(_) {}
    }
    voiceRecorder = null;
    voiceChunks = [];
    stopVoiceTracks();
    setVoiceUi(false);
  }

  function cancelVoiceRecord(){
    if(!voiceHolding && !voiceStarting && !voiceRecorder) return;
    resetVoiceSession();
    setVoiceStatus('');
  }

  async function startVoiceRecord(){
    if(voiceHolding || voiceStarting || voiceFinishing) return;
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder){
      setVoiceStatus('This browser cannot record audio. Type the payload instead.', true);
      return;
    }
    voiceHolding = true;
    voiceStarting = true;
    voiceFinalText = '';
    voiceLiveText = '';
    setVoiceStatus('');
    setVoiceUi(true);
    try{
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true }
      });
      if(!voiceHolding){
        stream.getTracks().forEach(function(track){ track.stop(); });
        voiceStarting = false;
        setVoiceUi(false);
        setVoiceStatus('Hold the mic to record.', false);
        return;
      }
      voiceStream = stream;
      voiceMimeType = pickVoiceMimeType();
      voiceChunks = [];
      voiceRecorder = voiceMimeType ? new MediaRecorder(stream, { mimeType: voiceMimeType }) : new MediaRecorder(stream);
      voiceRecorder.ondataavailable = function(event){
        if(event.data && event.data.size) voiceChunks.push(event.data);
      };
      voiceRecorder.start();
      voiceStartedAt = Date.now();
      startVoiceMeter(stream);
      startVoiceSpeech();
      voiceTimer = setInterval(function(){
        const timeEl = document.getElementById('voiceHudTime');
        if(timeEl) timeEl.textContent = formatVoiceTime(Date.now() - voiceStartedAt);
      }, 200);
      voiceMaxTimer = setTimeout(function(){
        finishVoiceRecord();
      }, VOICE_MAX_MS);
      voiceStarting = false;
    }catch(err){
      resetVoiceSession();
      const name = err && err.name;
      if(name === 'NotAllowedError' || name === 'SecurityError'){
        setVoiceStatus('Microphone permission was blocked. Allow the mic, then hold to record.', true);
      } else if(name === 'NotFoundError'){
        setVoiceStatus('No microphone was found on this device.', true);
      } else {
        setVoiceStatus('Could not start recording. Type the payload instead.', true);
      }
    }
  }

  function collectRecorderBlob(){
    return new Promise(function(resolve){
      const recorder = voiceRecorder;
      if(!recorder || recorder.state === 'inactive'){
        resolve(voiceChunks.length ? new Blob(voiceChunks, { type: voiceMimeType || 'audio/webm' }) : null);
        return;
      }
      recorder.onstop = function(){
        resolve(voiceChunks.length ? new Blob(voiceChunks, { type: recorder.mimeType || voiceMimeType || 'audio/webm' }) : null);
      };
      try { recorder.stop(); } catch(_) {
        resolve(voiceChunks.length ? new Blob(voiceChunks, { type: voiceMimeType || 'audio/webm' }) : null);
      }
    });
  }

  async function finishVoiceRecord(){
    if(voiceFinishing) return;
    if(!voiceHolding && !voiceStarting) return;
    const started = voiceStartedAt;
    const wasStarting = voiceStarting && !voiceRecorder;
    voiceHolding = false;
    if(wasStarting){
      setVoiceUi(false);
      return;
    }
    if(!voiceRecorder){
      resetVoiceSession();
      return;
    }
    voiceFinishing = true;
    if(voiceTimer){ clearInterval(voiceTimer); voiceTimer = null; }
    if(voiceMaxTimer){ clearTimeout(voiceMaxTimer); voiceMaxTimer = null; }
    const durationMs = Date.now() - started;
    stopVoiceMeter();
    const speechWait = waitForSpeechEnd();
    const blob = await collectRecorderBlob();
    await speechWait;
    stopVoiceTracks();
    voiceRecorder = null;
    voiceChunks = [];
    setVoiceUi(false);
    voiceFinishing = false;

    if(durationMs < VOICE_MIN_MS){
      setVoiceStatus('Hold the mic to record.', false);
      return;
    }

    if(blob) showVoiceClip(blob, durationMs);

    const spoken = (voiceFinalText || voiceLiveText).replace(/\s+/g, ' ').trim().slice(0, 256);
    if(spoken){
      setPayload(spoken);
      const intent = interpretCustomPayload(spoken);
      if(intent && intent.code){
        setVoiceStatus(intent.kind + ' QR generated from your recording.');
      } else if(intent && intent.error){
        setVoiceStatus(intent.error, true);
      } else {
        setVoiceStatus('QR generated from your recording.');
      }
      return;
    }

    if(!(window.SpeechRecognition || window.webkitSpeechRecognition)){
      setVoiceStatus('Recording saved, but this browser cannot turn speech into text. Type the payload to generate the QR.', true);
      return;
    }
    setVoiceStatus('Could not hear any words. Hold the mic and speak, then release.', true);
  }

  (function bindVoiceQr(){
    const mic = document.getElementById('voiceMicBtn');
    if(!mic) return;
    ensureVoiceBars();

    mic.addEventListener('pointerdown', function(event){
      if(event.button != null && event.button !== 0) return;
      event.preventDefault();
      try { mic.setPointerCapture(event.pointerId); } catch(_) {}
      startVoiceRecord();
    });
    mic.addEventListener('pointerup', function(event){
      event.preventDefault();
      finishVoiceRecord();
    });
    mic.addEventListener('pointercancel', function(){
      finishVoiceRecord();
    });
    mic.addEventListener('contextmenu', function(event){
      event.preventDefault();
    });
    mic.addEventListener('keydown', function(event){
      if(event.key !== ' ' && event.key !== 'Enter') return;
      if(event.repeat) return;
      event.preventDefault();
      startVoiceRecord();
    });
    mic.addEventListener('keyup', function(event){
      if(event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      finishVoiceRecord();
    });

    const clipPlay = document.getElementById('voiceClipPlay');
    const clipAudio = document.getElementById('voiceClipAudio');
    if(clipPlay && clipAudio){
      const playIcon = clipPlay.querySelector('.voice-clip-play-icon');
      const pauseIcon = clipPlay.querySelector('.voice-clip-pause-icon');
      clipPlay.addEventListener('click', function(){
        if(clipAudio.paused){
          clipAudio.play().catch(function(){});
        } else {
          clipAudio.pause();
        }
      });
      clipAudio.addEventListener('play', function(){
        if(playIcon) playIcon.hidden = true;
        if(pauseIcon) pauseIcon.hidden = false;
      });
      clipAudio.addEventListener('pause', function(){
        if(playIcon) playIcon.hidden = false;
        if(pauseIcon) pauseIcon.hidden = true;
      });
      clipAudio.addEventListener('ended', function(){
        if(playIcon) playIcon.hidden = false;
        if(pauseIcon) pauseIcon.hidden = true;
      });
    }
  })();

  function selectGroupValue(id, value){
    const group = document.getElementById(id);
    if(!group) return;
    group.dataset.value = value;
    group.querySelectorAll('.opt').forEach(o=>{
      o.classList.toggle('selected', o.textContent === value);
    });
  }

  const clearDraftBtn = document.getElementById('clearDraftBtn');
  if(clearDraftBtn){
    clearDraftBtn.addEventListener('click', ()=>{
      if(activeTab === 'qr'){
        setPayload('');
        clearVoiceClip();
        setVoiceStatus('');
        return;
      }
      if(activeTab === 'bin'){
        const bin = getTemplates().bin.validation;
        document.getElementById('bin-xxx').value = String(bin.xxx.min);
        document.getElementById('bin-zzzz').value = String(bin.zzzz.min);
        selectGroupValue('bin-y', 'A');
      } else if(activeTab === 'cart'){
        document.getElementById('cart-xxx').value = String(getTemplates().cart.validation.xxx.min);
      } else if(activeTab === 'cartbin'){
        document.getElementById('cartbin-xxx').value = String(getTemplates().cartbin.validation.xxx.min);
        selectGroupValue('cartbin-y', 'A');
        selectGroupValue('cartbin-z', '1');
      } else if(activeTab === 'scan'){
        stopSpeech();
        document.getElementById('scan-value').value = '';
        if(getScanMode() === 'speak'){
          setSpeakStatus('Mic is off. Listening uses the browser speech service; RackTag does not store audio.');
        }
      }
      refresh();
    });
  }

  ['themeToggle', 'themeToggleDesktop'].forEach(function(id){
    const themeToggle = document.getElementById(id);
    if(!themeToggle) return;
    themeToggle.addEventListener('click', ()=>{
      const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const next = current === 'light' ? 'dark' : 'light';
      applyTheme(next);
      trackUsage('theme_change', { metadata: { theme: next } });
    });
  });

  document.querySelectorAll('.step').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const input = document.getElementById(btn.dataset.target);
      if(!input) return;
      const dir = Number(btn.dataset.step) || 0;
      const min = Number(input.min);
      const max = Number(input.max);
      let value = parseInt(input.value, 10);
      if(!Number.isFinite(value)) value = Number.isFinite(min) ? min : 0;
      value += dir;
      if(Number.isFinite(min)) value = Math.max(min, value);
      if(Number.isFinite(max)) value = Math.min(max, value);
      input.value = String(value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  const zoomBtn = document.getElementById('zoomBtn');
  const tagStage = document.querySelector('.tag-stage');
  if(zoomBtn && tagStage){
    zoomBtn.addEventListener('click', ()=>{
      const on = tagStage.classList.toggle('is-zoomed');
      zoomBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  const analyticsOptIn = document.getElementById('analyticsOptIn');
  if(analyticsOptIn){
    analyticsOptIn.checked = isAnalyticsEnabled();
    analyticsOptIn.addEventListener('change', ()=>{
      if(analyticsOptIn.checked){
        setAnalyticsEnabled(true);
        trackUsage('analytics_enabled');
      } else {
        trackUsage('analytics_disabled');
        setAnalyticsEnabled(false);
      }
    });
  }
  applyTemplateChrome();
  loadOrgContext().finally(function(){
    trackUsage('app_open');
    try { refresh(); } catch(err) { console.error('RackTag refresh failed', err); }
  });

  activateTab(activeTab);
})();
