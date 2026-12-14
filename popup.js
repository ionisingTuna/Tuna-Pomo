const $ = (id) => document.getElementById(id);
let state = null;

const fmt = (ms) => {
  const s = Math.max(Math.ceil(ms / 1000), 0);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
};
const left = () => (state.running ? state.endsAt - Date.now() : state.remainingMs);

function render() {
  if (!state) return;
  $("time").textContent = fmt(left());
  $("toggle").textContent = state.running ? "Pause" : "Start";
  document.body.classList.toggle("break", state.mode === "break");
  $("m-focus").classList.toggle("active", state.mode === "focus");
  $("m-break").classList.toggle("active", state.mode === "break");
  document.title = $("time").textContent;
}

const send = async (msg) => { state = await chrome.runtime.sendMessage(msg); render(); };

$("toggle").onclick = () => send({ type: state.running ? "pause" : "start" });
$("reset").onclick = () => send({ type: "reset" });
document.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => send({ type: "switch", mode: b.dataset.mode })));

send({ type: "get" });
setInterval(async () => {
  if (!state) return;
  if (state.running && state.endsAt - Date.now() <= 0) { await send({ type: "get" }); return; }
  render();
}, 250);
