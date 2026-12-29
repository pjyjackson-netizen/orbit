# Orbit

**English** · [简体中文](README.zh-CN.md)

A local project board for one person working with several AI assistants.

You ask Claude to start something, hit a usage limit, move to ChatGPT, then bring in Gemini for a second opinion. Orbit keeps track of who has the work, what was really checked, and what still needs your decision. It is one HTML file. There is no server, account or installation.

**[Try it in your browser](https://pjyjackson-netizen.github.io/orbit/)**. It opens with a demo workspace, so nothing on your computer is touched until you connect a folder.

![Overview of Orbit: relay desk, handoff pack, relay record, all projects, results and dark theme](docs/overview-en.jpg)

> **Version 0.14.2, a preview release.** Orbit reads and writes files in the folder you choose. Try it with an empty folder first, and keep your own backups.

## Who it is for

**One person, several AI assistants, a handful to a few dozen projects.** Orbit is for people whose work moves between Claude, ChatGPT, Gemini, Codex and others, and who keep losing track of who did what.

| Your situation | Fit |
|---|---|
| Side projects, scripts, research, writing and study with AI | Good. Keep them in the Orbit workspace. |
| A long-running project that already uses Git | Good, next to Git. [Link it](#already-have-a-project) and leave it where it is. |
| A team sharing one board | Not a fit. There are no accounts, live sync or locks. Use GitHub Issues or Projects. |
| Automatic multi-agent runs | Not a fit. Orbit does not start or control agents. |

**Orbit does not replace Git.** Git records how the code changed. Orbit records who has the work, what was checked, what is still open and what you decided.

### How far it goes

| | Limit |
|---|---|
| Linked projects | Any size, as long as you only track status and handoffs |
| File changes, for any project | File changes are tracked for up to 1,500 files and folders, five subfolder levels deep. Beyond that it still works, but change tracking is partial. |
| Number of projects | No fixed limit. Checking 100 small projects (3,000 files in total) took about 2.5 seconds in a test using browser storage. Real folders may differ. |
| History | Last 100 detected changes and 40 baton events per project |
| `PROJECT.md` | Up to 1 MB |

## Try it

1. Download [`index.html`](index.html) and open it in **Edge or Chrome on a computer**.
2. Take the one-minute tour, or skip it and look around the built-in demo. Nothing is saved.
3. Select **Connect folder** and choose an empty folder. Orbit creates `General`, `Projects`, `Shared` and `Archive` inside it. If the folder already has files, Orbit offers to use an `Orbit` subfolder and leaves your files alone.
4. Create a project, open it, and copy a handoff pack into any AI chat.

Firefox, Safari and phones can show the demo but cannot connect a folder, because they lack the file access Orbit needs.

## Already have a project?

Link it. Orbit then keeps track of who is working on it, how far it got, what must not change and what needs your decision. When you switch AI, copy a handoff pack and the next one knows which folder to open and what to do.

You do not need to move anything. Select **New project**, then **Link existing project**, and paste its path. Orbit keeps a small record of its own with the status, guardrails and handoffs, and never changes your folder. Handoff packs tell the AI where the code is and where the report goes.

To see which files changed, open the project and select **Show file changes**. Orbit asks the browser for **read-only** access and lists added, changed and removed files from then on. It records names, times and sizes. Once allowed, handoff packs also include file names. After you reopen the page, the browser may ask again.

Linked projects have no Time Travel snapshots. Git covers that better.

## What it does

- **Passing the baton.** See who holds each project. Drag a card to hand it over.
- **Handoff packs.** Copy the goal, guardrails, open questions and recent changes in one click. There are versions for coding agents, web chats and independent reviewers. If the previous AI was cut off before it reported, tick the box and the pack tells the next one to check the half-finished work first. **New chat in Claude Code** and **New chat in Codex** start a new conversation in the right folder with a short prompt filled in. Nothing is sent until you press Enter. For Codex CLI and Antigravity CLI, Orbit copies a terminal command that starts a new conversation. The full pack is saved as `.orbit-pack.md` in the project record folder. The pack also asks Claude Code and Codex to save the ID of their conversation, so you can later **go back to the earlier conversation** with its context intact and hand it only what changed. You can also pin one conversation per AI, by its ID (Codex, Claude Code, Antigravity CLI) or by its web address (ChatGPT, Gemini, Claude), and new ones will not replace it.
- **Compressed code context (optional)**: inside a new-chat handoff pack, expand **Attach compressed code context** to include selected code files alongside the pack. Pick **Skip**, **Outline** or **Full** per file (or use **Smart pick**), with a live token budget meter. Large base64 blobs are stripped automatically, license and lock files are skipped by default in Smart pick, and suspected secrets are blocked.
- **Division of work (optional)**: when several AIs work on one project at the same time, write down who does what and which files they own. Each writes its own report, so nothing is overwritten.
- **Results**: open a project to see the images, videos and web pages it produced, and pin the ones that matter. The AI lists its results in the closing report, so you can look at them before you apply it.
- **A nudge before the limit runs out**: on the Relay desk, set a number such as 15% left and choose who should take over. When it is reached, Orbit tells you and gets the handoff ready for the next AI. You make the final click. It needs a limit reading from the last six hours, and the Orbit page must be open.
- **Closing reports.** The AI ends with a small JSON report. You check it before anything is written back. "Verified" and "not verified" stay separate. Skip it for small jobs, and use it before you switch AI, start a new chat or take a break.
- **Your decisions.** Questions for you collect in one place. Finished work waits for you to accept it or send it back.
- **Time Travel.** Optional text snapshots in a second local folder, with comparison and single-file restore.
- **Light, dark and dressed up.** Wallpapers, a character called Marigold, or a plain background.
- **Compare (optional).** For research, writing or a hard decision, put one question to several AIs, compare the answers without names, then decide. You do not need it for everyday handoffs.

## Good to know

- **Orbit does not run AI models.** You copy text to them, or a local agent reads and writes the files.
- **The baton is a reminder, not a lock.** Nothing stops two tools from editing the same file.
- **Snapshots are plain text and are not a full backup.** They skip media, binaries, very large files and some sensitive names. Files that look like they contain keys are skipped too, but no filter catches everything.
- **Privacy.** The page's security policy blocks network connections, so the page itself sends nothing. The optional usage helper is a separate program, described below. A handoff pack goes wherever you paste it, so read it first. If your folder is synced, your sync service sees those files.
- **Usage limits start as "Unknown".** Orbit cannot measure or look them up. Select **Record manually** on the Relay desk, let a local AI that can see its own limits write them when it finishes, or use the [optional helper](#automatic-usage-limits-optional). Readings go stale after six hours. Everything else works without them.

<details><summary>Format of <code>Shared/ai-quota.json</code></summary>

```json
{
  "format": "quota-1",
  "ai": {
    "Claude": {
      "at": "2026-01-01T09:00:00Z",
      "via": "tool",
      "windows": [
        { "name": "5 hours", "used": 40, "resetsAt": "2026-01-01T12:00:00Z" }
      ]
    }
  }
}
```

`used` is the percentage already used. Readings older than six hours are shown as stale.
</details>

## Automatic usage limits (optional)

You only need `index.html` to use Orbit. If you want limits to update by themselves, run a small helper. It needs Python 3.9 or later and nothing else. It does not start by itself: [download usage.py](https://pjyjackson-netizen.github.io/orbit/tools/usage.py), open a terminal in the folder you saved it in, and type the first command. On a Mac, use `python3`.

```
python usage.py            # asks for permission, then updates once
python usage.py --watch    # keeps updating every 5 minutes until you close it
python usage.py --revoke   # withdraws permission and deletes the readings
```

It covers the plan limits of **three products only**, and asks about each one separately. The default answer is no.

| Product | What it does if you agree | Network |
|---|---|---|
| Codex | Reads the limit figures at the end of your recent local Codex files. Those files contain your chats, but only the figures are used. | None |
| Claude Code | Runs its built-in `/usage` | Claude Code contacts Anthropic |
| Antigravity | Runs `agy usage` | `agy` contacts Google |

ChatGPT and Gemini on the web, and pay-as-you-go APIs, are not supported. Record those yourself where a card is shown. If a program is not on your system path, the helper lets you paste its location. Run it again with `--setup` to change your answers. The helper stores percentages and times only, in `Shared/ai-quota-local.json`. It installs no scheduled task. These products can change their output at any time, and the helper then reports that it cannot read them instead of guessing.

## Files Orbit writes

| File | Where | Purpose |
|---|---|---|
| `project.json`, `PROJECT.md` | each project | Status and notes. Written when you save or confirm something. |
| `.orbit-history.json` | each project | Detected changes, up to 100 entries |
| `orbit-answers.json` | each project | Side by side questions and answers |
| `tools.json` | `Shared` | Your tool shelf |
| `.orbit-workspace.json` | workspace root | A random ID that keeps snapshots of different workspaces apart. Created when you turn on Time Travel. |

Snapshots go to `Orbit/TimeTravel` in the separate folder you pick. AI agents may add `orbit-handoff.json` (or `orbit-handoff-<name>.json` when work is divided) and an `orbit-answers` folder to a project.

## Tests

```
python tests/run.py          # the page
python tests/test_usage.py   # the usage helper
```

This needs Python 3.9 or later and Edge or Chrome, with no packages to install. Tests use an in-memory workspace and a temporary browser profile. So far they have been run on Windows 11 with Edge only.

## License

Code is under the [MIT License](LICENSE). The Marigold artwork is free to use for anything ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). The font has its own license. See [NOTICE.md](NOTICE.md). Orbit is an independent project, not affiliated with Anthropic, OpenAI or Google.
