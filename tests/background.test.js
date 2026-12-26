import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// In-memory mock of the chrome.* APIs background.js uses.
const store = {};
const alarms = [];
const notifications = [];

globalThis.chrome = {
  storage: {
    local: {
      get: async (keys) =>
        Object.fromEntries(keys.filter((k) => k in store).map((k) => [k, store[k]])),
      set: async (obj) => Object.assign(store, obj),
    },
  },
  alarms: {
    create: async (name, info) => alarms.push({ name, info }),
    clearAll: async () => {
      alarms.length = 0;
    },
    onAlarm: { addListener: () => {} },
  },
  action: {
    setBadgeText: async () => {},
    setBadgeBackgroundColor: async () => {},
  },
  notifications: {
    create: (opts) => notifications.push(opts),
  },
  runtime: { onMessage: { addListener: () => {} } },
};

const { DURATIONS, getState, start, pause, reset, finish } = await import("../background.js");

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  alarms.length = 0;
  notifications.length = 0;
});

test("initial state is a paused 25 minute focus session", async () => {
  const s = await getState();
  assert.equal(s.mode, "focus");
  assert.equal(s.running, false);
  assert.equal(s.remainingMs, DURATIONS.focus);
});

test("start runs the timer and schedules the finish alarm", async () => {
  const before = Date.now();
  const s0 = await getState();
  await start();
  const s = await getState();
  assert.equal(s.running, true);
  assert.ok(s.endsAt >= before + s0.remainingMs, "endsAt is in the future");
  assert.ok(alarms.some((a) => a.name === "finish"), "finish alarm created");
});

test("pause stops the clock and keeps the remaining time", async () => {
  await start();
  await new Promise((r) => setTimeout(r, 20));
  await pause();
  const s = await getState();
  assert.equal(s.running, false);
  assert.equal(s.endsAt, 0);
  assert.ok(s.remainingMs > 0 && s.remainingMs < DURATIONS.focus);
  assert.equal(alarms.length, 0, "alarms cleared");
});

test("reset restores the full duration for the given mode", async () => {
  await start();
  await reset("break");
  const s = await getState();
  assert.equal(s.mode, "break");
  assert.equal(s.running, false);
  assert.equal(s.remainingMs, DURATIONS.break);
});

test("finish switches focus to break and notifies", async () => {
  await finish();
  const s = await getState();
  assert.equal(s.mode, "break");
  assert.equal(s.running, false);
  assert.equal(s.remainingMs, DURATIONS.break);
  assert.equal(notifications.length, 1);
  assert.match(notifications[0].title, /Focus done/);
});

test("finish switches break back to focus", async () => {
  await reset("break");
  notifications.length = 0;
  await finish();
  const s = await getState();
  assert.equal(s.mode, "focus");
  assert.equal(s.remainingMs, DURATIONS.focus);
  assert.match(notifications[0].title, /Break over/);
});

test("durations are the classic 25/5 pomodoro", () => {
  assert.equal(DURATIONS.focus, 25 * 60000);
  assert.equal(DURATIONS.break, 5 * 60000);
});


test("the fourth completed focus session schedules a 15 minute long break", async () => {
  for (let completed = 1; completed <= 4; completed++) {
    await finish();
    const state = await getState();
    assert.equal(state.mode, completed === 4 ? "long" : "break");
    assert.equal(state.completedFocus, completed % 4);
    if (completed === 4) {
      assert.equal(state.remainingMs, 15 * 60000);
      assert.match(notifications.at(-1).message, /Long break/);
    }
    await finish();
    assert.equal((await getState()).mode, "focus");
  }
});

test("mode switches and resets do not count as focus completions", async () => {
  await reset("long");
  await finish();
  assert.equal((await getState()).completedFocus, 0);
  await reset("focus");
  assert.equal((await getState()).completedFocus, 0);
});
