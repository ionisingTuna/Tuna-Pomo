# Tuna Pomo

https://github.com/user-attachments/assets/2b7d88bb-7ff9-4400-8178-fb1369109202

**[Watch the 8 second promo](./promo/promo.mp4)**

A simple pomodoro timer as a Chrome extension (Manifest V3).

- 25 minute focus, 5 minute short break, and a 15 minute long break after four completed focus sessions
- Start, pause, reset, switch mode
- Keeps running when the popup is closed; minutes left show on the toolbar badge
- Desktop notification when a session ends, then switches to the next mode

## Screenshots

<p>
  <img src="./focus-timer.png" alt="Tuna Pomo focus mode with 25 minutes ready" width="240">
  <img src="./break-timer.png" alt="Tuna Pomo break mode with five minutes ready" width="240">
</p>

Focus and break modes, captured from the installed extension.

## Install (unpacked)

1. Open `chrome://extensions`
2. Turn on Developer mode
3. Click "Load unpacked" and pick this folder

## Development

The timer logic in `background.js` is covered by Node's built-in test runner
(no dependencies):

```bash
npm test
```

CI runs the tests and validates `manifest.json` on every push and pull request.

## License

MIT - see [LICENSE](LICENSE).

## Architecture

```mermaid
flowchart TD
    A["popup.html and popup.js: timer controls"] -->|"Extension messages"| B["background.js: timer service worker"]
    B <-->|"State"| C["chrome.storage.local"]
    B <-->|"Schedule or receive alarm"| D["Chrome Alarms"]
    B --> E["Update badge and notify at phase change"]
```

## Local setup

```mermaid
flowchart TD
    A["Open chrome://extensions"] --> B["Enable Developer mode"]
    B --> C["Load unpacked: select the repo folder"]
    C --> D["Open Tuna Pomo from the toolbar"]
    E["Node.js for development checks"] --> F["npm test"]
```
