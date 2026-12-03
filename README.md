# Teletext

A dark teletext theme for the Claude Code desktop app.

![Illustrated preview of the Teletext theme](assets/preview.png)

*Illustration made from the theme's own colors, header line and loader; the app may look slightly different.*

- **Backdrop:** a black screen with scan lines, one still SVG.
- **Header line** right above the message box, in teletext color blocks: the project folder and a counter that moves on with each prompt (THEMES 000, 001 …) in a blue block, the share of the context window in use, how long the session has run, the files and lines changed since the last commit (in a Git project), a green play sign when it is your turn to write and a red pause sign while Claude works, the weekday and date, and the time.
- **Colors:** the broadcast colors red, green, yellow, blue, magenta, cyan and white on black. Dark mode only.
- **Messages:** your messages as red blocks with white text, replies black with white text, tool rows blue with yellow text, all in a monospace font.
- **Loader:** three boxes that type a page number (101, 127, 152 …) with the labels THINKING, SENDING, WRITING and WORKING.

The task list cards, sidebar, buttons and message box keep the app's own look; mods cannot style them.

## Install

```
/plugin marketplace add desireedaydreams/teletext
/plugin install teletext@teletext
```

Restart the app afterwards.

## Deutsch

Ein dunkles Teletext-Theme für die Claude-Code-Desktop-App: schwarzer Bildschirm, Sendefarben, Bildzeilen, eine Kopfzeile mit Tag und Uhrzeit über dem Eingabefeld, und ein Ladebalken, der Seitennummern eintippt. Nur Dunkelmodus.

## License

MIT, see [LICENSE](LICENSE).
