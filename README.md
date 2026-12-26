# Change a game in one terminal session

[Play both Tiny Golf starters](https://opentoken2.vercel.app/compare), choose a change and run it once in your own Codex or Claude Code. You get a public game, a usage receipt and a blind comparison to share. No OpenToken account or pairing code.

**This uses your subscription and publishes code.** The token target can be exceeded. A CLI may report usage only when it finishes. Keep the terminal open and press Ctrl+C to stop. Any usage up to that point still counts.

## Review and run

Use Mac or Linux with Node.js 20.3 or newer and the stock CLI already signed in to your subscription. Run from a trusted directory. Inspect [solo.mjs](solo.mjs), [Gull Point](gull.html) and [Breakwater Bay](bay.html) first. The script uses only Node built-ins.

```sh
git clone https://github.com/monterey-ai-labs/opentoken-run.git
cd opentoken-run
node solo.mjs
```

You can also skip straight to a preset, for example a two-player game on Breakwater Bay.

```sh
node solo.mjs claude bay match
```

| App | Starter | Change |
| --- | --- | --- |
| `codex` or `claude` | `gull` or `bay` | `line` to preview a bounce, `retry` to repeat a shot, or `match` for two players |

You choose the model, token target and whether to list the result for playtesting. Read the exact request, then enter the confirmation phrase to start or press Enter to cancel. No unattended approvals.

## What leaves the computer

After approval the script checks the CLI login and asks OpenToken to reserve one public build. It sends the preset, model, token target, approval and playtesting choice. The script compares the returned build settings and starter hash with its local copy of the approved settings and SHA-256. It constructs the instructions locally.

The coding app receives the public source and request in a fresh temporary directory. Codex returns a page in one answer. Claude Code can edit a single temporary page with the included project tools. Your local CLI settings can affect its behavior. Use a configuration you trust. The script sends usage during the run and the finished HTML to OpenToken. It does not send your subscription login, CLI logs, working tree or browser votes to OpenToken.

The build and usage are public under a guest name even when you skip the playtesting list. Usage is reported by the local worker and includes cached tokens. A failed or stopped run can leave a public receipt. There is no browser stop button. If the response is interrupted, check the printed link before running again.

## Check the download

The SHA-256 of this version of [solo.mjs](solo.mjs) is `d554fc5fb7ac4ad219c4a4712af34f2d32e15a56edcc42c7014bf7a812ff30fd`. To compare the hosted script without executing it, run these commands in this folder.

```sh
curl -qfsS https://opentoken2.vercel.app/solo.mjs -o downloaded.mjs
cmp solo.mjs downloaded.mjs
```

With Python 3 and Node.js 20.3+, `node test.mjs` exercises consent, cancellation, login, starter integrity and one-time submission with an isolated test CLI. It makes no provider calls.

To compare two HTML files without publishing either one, use [OpenToken Compare](https://github.com/monterey-ai-labs/opentoken-compare).
