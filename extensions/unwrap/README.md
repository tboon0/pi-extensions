# /unwrap

Select text from an assistant reply in the Pi terminal on macOS. Press **⌘C** if your terminal does not copy on selection. Run `/unwrap` without arguments, then paste as usual. Pi must run on the Mac that owns the clipboard.

The command searches only assistant reply text on the current branch. It ignores user messages and tool output, so a copy you pasted back into the session does not count as a second match. It compares the copied rows to one continuous source span. At row boundaries it allows terminal padding and wraps inside words. On one unique match it copies the original slice, including its indentation, blank lines and line endings. It never joins separate messages or text blocks.

A missing or repeated match leaves the clipboard alone. If the terminal copied padding before the first word or after the last word, try `/unwrap trim`. This explicitly discards whitespace at both ends, including indentation and blank lines. It still requires a unique source match. Select a longer passage if the text repeats. Start and end on rows with text. Selections that include UI decorations, rendered Markdown that differs from the source, or very large selections or sessions may not match.

Clipboard access is on demand only, through macOS `pbpaste` and `pbcopy`. Text travels through pipes, not shell arguments. The command never prints clipboard text, stores it in session history, or sends it to a model.

## Install from a local clone

```sh
pi install /absolute/path/to/pi-extensions/extensions/unwrap
```

Run `/reload` in an existing session. If the whole clone is already installed, only `/reload` is needed.
