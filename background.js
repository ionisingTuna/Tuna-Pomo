// State lives in chrome.storage.local: {mode, running, endsAt, remainingMs, completedFocus}
const DURATIONS = { focus: 25 * 60000, break: 5 * 60000, long: 15 * 60000 };
const LABELS = { focus: "Focus", break: "Short break", long: "Long break" };

async function getState() {
  const s = await chrome.storage.local.get(["mode", "running", "endsAt", "remainingMs", "completedFocus"]);
  const mode = Object.hasOwn(DURATIONS, s.mode) ? s.mode : "focus";
  const completedFocus = Number.isInteger(s.completedFocus) && s.completedFocus >= 0 && s.completedFocus < 4 ? s.completedFocus : 0;
  return { mode, completedFocus, running: !!s.running, endsAt: s.endsAt || 0, remainingMs: s.remainingMs ?? DURATIONS[mode] };
}

async function setBadge(state) {
  if (!state.running) { await chrome.action.setBadgeText({ text: "" }); return; }
  const mins = Math.ceil((state.endsAt - Date.now()) / 60000);
  await chrome.action.setBadgeText({ text: String(Math.max(mins, 0)) });
  await chrome.action.setBadgeBackgroundColor({ color: state.mode === "focus" ? "#d9480f" : "#2b8a3e" });
}

async function start() {
  const st = await getState();
  const endsAt = Date.now() + st.remainingMs;
  await chrome.storage.local.set({ running: true, endsAt });
  await chrome.alarms.create("finish", { when: endsAt });
  await chrome.alarms.create("tick", { periodInMinutes: 1 });
  await setBadge({ ...st, running: true, endsAt });
}

async function pause() {
  const st = await getState();
  const remainingMs = Math.max(st.endsAt - Date.now(), 0);
  await chrome.alarms.clearAll();
  await chrome.storage.local.set({ running: false, remainingMs, endsAt: 0 });
  await setBadge({ ...st, running: false });
}

async function reset(mode) {
  const st = await getState();
  const m = Object.hasOwn(DURATIONS, mode) ? mode : st.mode;
  await chrome.alarms.clearAll();
  await chrome.storage.local.set({ mode: m, running: false, endsAt: 0, remainingMs: DURATIONS[m] });
  await setBadge({ running: false });
}

async function finish() {
  const st = await getState();
  const completedFocus = st.mode === "focus" ? (st.completedFocus + 1) % 4 : st.completedFocus;
  const next = st.mode === "focus" ? (completedFocus === 0 ? "long" : "break") : "focus";
  await chrome.alarms.clearAll();
  await chrome.storage.local.set({ mode: next, completedFocus, running: false, endsAt: 0, remainingMs: DURATIONS[next] });
  await setBadge({ running: false });
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icon128.png",
    title: st.mode === "focus" ? "Focus done" : "Break over",
    message: `Up next: ${LABELS[next]} (${DURATIONS[next] / 60000} min).`
  });
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "finish") {
    const state = await getState();
    if (state.running && state.endsAt === alarm.scheduledTime) await finish();
  }
  else if (alarm.name === "tick") await setBadge(await getState());
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg.type === "start") await start();
    else if (msg.type === "pause") await pause();
    else if (msg.type === "reset") await reset();
    else if (msg.type === "switch") await reset(msg.mode);
    sendResponse(await getState());
  })();
  return true;
});

export { DURATIONS, getState, start, pause, reset, finish };
