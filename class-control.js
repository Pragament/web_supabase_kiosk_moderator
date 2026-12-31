const managedApps = [
  'notepad.exe', 'calc.exe', 'calculatorapp.exe', 'mspaint.exe',
  'chrome.exe', 'msedge.exe', 'firefox.exe', 'brave.exe', 'opera.exe',
  'winword.exe', 'excel.exe', 'powerpnt.exe', 'vlc.exe', 'code.exe',
  'teams.exe', 'zoom.exe', 'discord.exe', 'spotify.exe', 'blender.exe',
  // Linux only. The names above also cover the same apps on Linux, for example firefox.
  'gedit', 'gnome-text-editor', 'gnome-calculator', 'soffice.bin',
].sort();

export function classControl(client, authorized, onClassCreated, onPresence) {
  const $ = (id) => document.getElementById(id);
  const panel = $('class-control');
  const tell = (message) => { $('class-message').textContent = message; };
  let sessions = [];
  let pending = false;
  let shownMode = {};
  let generation = 0;
  let rules = [];
  let devices = [];
  let freeing = null;
  const allowed = () => authorized() && navigator.onLine && panel.open;
  const current = () => sessions.find(({id}) => id === $('managed-session').value);
  const reloadOptions = (select, options) => {
    const selected = select.value;
    // Replacing unchanged options would close a list the teacher has open.
    if (options.length === select.options.length && options.every(([text, value], index) =>
      select.options[index].text === text && select.options[index].value === value)) return;
    select.replaceChildren(...options.map(([text, value]) => new Option(text, value)));
    if (options.some(([, value]) => value === selected)) select.value = selected;
  };
  const endTime = (row) => new Date(row.expires_at).toLocaleTimeString('en-IN',
    {timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit'});
  async function rpc(name, values) {
    const {data, error} = await client.rpc(name, values);
    if (error) throw new Error(error.message);
    return data;
  }
  function controls() {
    const ready = allowed() && !pending;
    for (const id of ['create-class', 'app-rule', 'website-rule']) {
      for (const item of $(id).elements) item.disabled = !ready || (id !== 'create-class' && !current()?.active);
    }
    $('refresh-class').disabled = !ready;
    $('start-class').disabled = !ready || !$('managed-class').value;
    $('end-class').disabled = !ready || !current()?.active;
    $('copy-code').disabled = !ready || !current()?.active;
    $('app-mode').disabled = !ready || !current()?.active;
    $('save-app-mode').disabled = $('app-mode').disabled;
  }
  async function presence() {
    const version = generation;
    const selected = current();
    const rows = selected ? await rpc('kiosk_class_presence', {p_session: selected.id}) : [];
    if (version !== generation || !allowed() || current()?.id !== selected?.id) return;
    devices = rows;
    onPresence($('managed-class').value, rows);
    const computers = new Map(rows.map((row) => [row.device_id, row.pc_name]));
    reloadOptions($('website-target'), [['All computers', ''], ...[...computers].map(([id, name]) => [name, id])]);
    reloadOptions($('policy-target'), [['All computers', 'CLASS'], ...rows.filter((row) => row.online)
      .flatMap((row) => [[`Computer · ${row.pc_name}`, `DEVICE:${row.device_id}`],
        [`Student · ${row.student_name}`, `STUDENT:${row.student_session}`]])]);
    $('class-presence').replaceChildren(...rows.map((row) => {
      const tr = document.createElement('tr');
      const status = row.online && row.status !== 'FAILED' && row.applied_version !== selected.policy_version
        ? 'Pending' : row.status;
      for (const value of [row.student_name, row.roll_number, row.pc_name, row.online ? 'Online' : 'Offline',
        new Date(row.last_seen).toLocaleTimeString('en-IN', {timeZone: 'Asia/Kolkata'}),
        `${status} · v${row.applied_version ?? '–'}`]) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      return tr;
    }));
  }
  // The first press asks again on the button itself, because the PC stops recording until it gets a number again.
  function freeButton(row) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary';
    const label = () => freeing === row.device_id ? `Really free PC ${row.pc_name}?` : 'Free this number';
    button.textContent = label();
    button.addEventListener('click', () => {
      if (freeing !== row.device_id) {
        freeing = row.device_id;
        button.textContent = label();
        return;
      }
      freeing = null;
      run(async () => {
        await rpc('kiosk_free_pc', {p_device: row.device_id});
        await loadSessions();
        tell(`The number ${row.pc_name} is free. The next computer that is set up can use it.`);
      });
    });
    return button;
  }
  async function loadComputers(classCode, version) {
    let computers = [];
    let message = '';
    try {
      if (classCode) computers = await rpc('kiosk_class_computers', {p_class: classCode});
      if (!computers.length) message = 'No registered computers yet. Set up the kiosk on a PC and type its number.';
    } catch {
      message = 'Registered computer status is unavailable.';
    }
    if (version !== generation || !allowed() || $('managed-class').value !== classCode) return;
    const active = new Set(devices.filter((row) => row.online).map((row) => row.device_id));
    $('computer-status').textContent = message;
    $('computer-rows').replaceChildren(...computers.map((row) => {
      const tr = document.createElement('tr');
      const connection = row.online ? (active.has(row.device_id) ? 'In class' : 'Online, waiting') : 'Offline';
      const baseline = row.edge_baseline == null ? 'Unknown' : row.edge_baseline ? 'Edge baseline (managed apps)' : 'Off';
      for (const value of [row.pc_name, connection, baseline, row.last_seen
        ? new Date(row.last_seen).toLocaleString('en-IN', {timeZone: 'Asia/Kolkata'}) : '—']) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      const td = document.createElement('td');
      if (row.can_free) td.append(freeButton(row));
      tr.append(td);
      return tr;
    }));
  }
  async function loadWebsiteRules(selected, version) {
    try {
      const rows = selected ? await rpc('kiosk_website_rules', {p_session: selected.id}) : [];
      if (version !== generation || !allowed() || current()?.id !== selected?.id) return;
      $('website-policy-status').textContent = rows.length ? '' : 'No website rules saved for this session.';
      $('website-rule-rows').replaceChildren(...rows.map((row) => {
        const tr = document.createElement('tr');
        const target = row.device_id ? devices.find((device) => device.device_id === row.device_id)?.pc_name
          ?? 'Selected computer' : 'All computers';
        for (const value of [row.domain, target, row.blocked ? 'Blocked' : 'Allowed']) {
          const cell = document.createElement('td');
          cell.textContent = value;
          tr.append(cell);
        }
        return tr;
      }));
    } catch {
      if (version !== generation || current()?.id !== selected?.id) return;
      $('website-rule-rows').replaceChildren();
      $('website-policy-status').textContent = 'Website rules are unavailable. Apply the website migration or try again.';
    }
  }
  function renderPolicy() {
    const selected = current();
    const [scope, target] = $('policy-target').value.split(':');
    const device = scope === 'STUDENT'
      ? devices.find((row) => row.student_session === target)?.device_id : target;
    $('app-policy-rows').replaceChildren();
    if (!selected) {
      $('app-policy-default').textContent = 'Start or select a class session to see its policy.';
      return;
    }
    const allowlist = selected.app_mode === 'ALLOWLIST';
    $('app-policy-default').textContent = allowlist
      ? 'Managed apps are blocked by default. Allow an app before students need it.'
      : 'Managed apps are allowed by default. Individual overrides may differ.';
    const effective = new Map();
    for (const tier of ['CLASS', 'DEVICE', 'STUDENT']) {
      for (const rule of rules) {
        if (rule.scope === tier && (tier === 'CLASS'
          || (tier === 'DEVICE' && rule.target_id === device)
          || (tier === 'STUDENT' && scope === tier && rule.target_id === target))) {
          effective.set(rule.process_name, rule);
        }
      }
    }
    for (const app of [...new Set([...managedApps, ...effective.keys()])].sort()) {
      const rule = effective.get(app);
      const unavailable = !managedApps.includes(app);
      const tr = document.createElement('tr');
      const status = unavailable ? 'Unsupported' : (rule?.blocked ?? allowlist) ? 'Blocked' : 'Allowed';
      for (const value of [app, status, rule?.scope ?? 'Class default']) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      $('app-policy-rows').append(tr);
    }
  }
  function showMode(selected) {
    if (!selected?.app_mode) return;
    // Keep a mode the teacher picked but has not applied yet.
    const unsaved = selected.active && shownMode.session === selected.id && $('app-mode').value !== shownMode.mode;
    if (!unsaved) $('app-mode').value = selected.app_mode;
    shownMode = {session: selected.id, mode: selected.app_mode};
  }
  async function loadSessions(selectedId) {
    const version = generation;
    const code = $('managed-class').value;
    const next = code ? await rpc('kiosk_class_sessions', {p_class: code}) : [];
    if (version !== generation || !allowed() || $('managed-class').value !== code) return;
    sessions = next;
    reloadOptions($('managed-session'), sessions.map((row) =>
      [`${row.active ? 'Active' : 'Ended'} · ${new Date(row.started_at).toLocaleString('en-IN', {timeZone: 'Asia/Kolkata'})}`, row.id]));
    if (selectedId) $('managed-session').value = selectedId;
    $('class-code').textContent = current()?.active ? `The class ends by itself at ${endTime(current())}. Students sign in on the kiosk, no code needed. Policy v${current().policy_version}. Code for kiosks of the older setup: ${current().join_code}`
      : current() ? 'This class session has ended and nothing is recorded. After Start class every student signs in again.' : '';
    showMode(current());
    $('class-updated').textContent = `Last updated ${new Date().toLocaleTimeString('en-IN', {timeZone: 'Asia/Kolkata'})}`;
    await presence();
    await loadComputers(code, version);
    const selected = current();
    await loadWebsiteRules(selected, version);
    try {
      const nextRules = selected ? await rpc('kiosk_app_rules', {p_session: selected.id}) : [];
      if (version !== generation || !allowed() || current()?.id !== selected?.id) return;
      rules = nextRules;
      renderPolicy();
    } catch {
      if (version !== generation) return;
      $('app-policy-rows').replaceChildren();
      $('app-policy-default').textContent = 'Saved policy rules are unavailable. Apply the application policy migration or try again.';
    }
  }
  async function loadClasses() {
    const version = generation;
    const {data: {user}, error: authError} = await client.auth.getUser();
    if (authError || !user) throw new Error('Sign in again to manage classes.');
    const {data, error} = await client.from('kiosk_classes').select('class_code,class_name,subject')
      .eq('owner_id', user.id).order('class_name');
    if (error) throw new Error(error.message);
    if (version !== generation || !allowed()) return;
    reloadOptions($('managed-class'), data.map((row) => [row.class_name, row.class_code]));
    await loadSessions();
  }
  async function run(task) {
    if (!allowed() || pending) return;
    pending = true;
    controls();
    try { await task(); } catch (error) { tell(error.message); } finally { pending = false; controls(); }
  }
  function reset() {
    generation++;
    shownMode = {};
    sessions = [];
    rules = [];
    devices = [];
    $('app-policy-rows').replaceChildren();
    for (const id of ['managed-class', 'managed-session', 'class-presence', 'policy-target',
      'website-target', 'website-rule-rows', 'website-policy-status', 'computer-rows', 'computer-status']) $(id).replaceChildren();
    for (const id of ['class-code', 'class-message', 'class-updated']) $(id).textContent = '';
    panel.open = false;
    controls();
  }
  panel.addEventListener('toggle', () => { controls(); if (panel.open) run(loadClasses); });
  $('managed-class').addEventListener('change', () => run(() => loadSessions()));
  $('refresh-class').addEventListener('click', () => run(() => loadSessions()));
  $('managed-session').addEventListener('change', () => run(() => loadSessions()));
  $('policy-target').addEventListener('change', renderPolicy);
  $('create-class').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const formElement = event.currentTarget;
    run(async () => {
      await rpc('kiosk_create_class', {p_name: form.get('className'), p_subject: form.get('subject'),
        p_app_mode: form.get('appMode')});
      formElement.reset();
      await loadClasses();
      await onClassCreated();
      tell('Class created. Every registered computer can use it.');
    });
  });
  $('start-class').addEventListener('click', () => run(async () => {
    const id = await rpc('kiosk_start_class', {p_class: $('managed-class').value});
    await loadSessions(id);
    tell(current() ? `The class runs until ${endTime(current())}.` : 'Class started.');
  }));
  $('end-class').addEventListener('click', () => run(async () => {
    await rpc('kiosk_end_class', {p_session: current().id});
    await loadSessions();
    tell('Class ended. Kiosks that are on remove the policy within 2 minutes.');
  }));
  $('copy-code').addEventListener('click', () => run(async () => {
    await navigator.clipboard.writeText(current().join_code);
    tell('Join code copied.');
  }));
  $('save-app-mode').addEventListener('click', () => run(async () => {
    const version = await rpc('kiosk_set_app_mode', {p_session: current().id, p_mode: $('app-mode').value});
    await loadSessions();
    tell(`Policy mode saved as version ${version}.`);
  }));
  $('app-rule').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const app = form.get('process').trim().toLowerCase();
    if (!managedApps.includes(app)) {
      tell('Enter a supported application from the policy list.');
      return;
    }
    const [scope, target] = form.get('target').split(':');
    run(async () => {
      const version = await rpc('kiosk_set_app_rule', {p_session: current().id, p_scope: scope,
        p_target: target || null, p_process: app, p_blocked: form.get('action') === 'block'});
      await loadSessions();
      tell(`Policy v${version} saved. The computers get it within 2 minutes, and their answers appear below.`);
    });
  });
  $('website-rule').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const domain = form.get('domain').trim().toLowerCase().replace(/\.$/, '');
    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(domain)) {
      tell('Enter a domain such as example.org.');
      return;
    }
    run(async () => {
      const version = await rpc('kiosk_set_website_rule', {p_session: current().id,
        p_device: form.get('device') || null, p_domain: domain, p_blocked: form.get('action') === 'block'});
      await loadSessions();
      tell(`Website policy v${version} saved. Paired browsers get it within 3 minutes.`);
    });
  });
  window.addEventListener('online', controls);
  window.addEventListener('offline', controls);
  return {reset};
}
