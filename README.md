# Tuna Pomo

A simple pomodoro timer as a Chrome extension (Manifest V3).

- 25 minute focus, 5 minute break
- Start, pause, reset, switch mode
- Keeps running when the popup is closed; minutes left show on the toolbar badge
- Desktop notification when a session ends, then switches to the next mode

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
