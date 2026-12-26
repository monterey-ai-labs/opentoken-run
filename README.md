# Build a game in one terminal session

[Play both Tiny Golf starters](https://opentoken2.vercel.app/compare), then try to beat one with a fresh build or a single change in your own Codex or Claude Code. You get a public game, a usage receipt and a blind comparison to share. No OpenToken account or pairing code.

**This uses your subscription and publishes code.** The token target can be exceeded. A CLI may report usage only when it finishes. Keep the terminal open and press Ctrl+C to stop. Any usage up to that point still counts.

## Review and run

Use Mac or Linux with Node.js 20.3 or newer and the stock CLI already signed in to your subscription. Run from a trusted directory. Inspect [open.mjs](open.mjs), [solo.mjs](solo.mjs), [Gull Point](gull.html) and [Breakwater Bay](bay.html) first. The two scripts use only Node built-ins.

```sh
git clone https://github.com/monterey-ai-labs/opentoken-run.git
cd opentoken-run
node open.mjs
```

### Play the Tiny Golf Open

[Read the request](https://opentoken2.vercel.app/compare/enter). Use `node open.mjs` to choose an app and opponent. The opponent is the game people compare yours against. Your coding app gets a blank file, the original request and instructions for making a single offline page. It never gets the opponent’s code. You can also start directly with an app and opponent.

```sh
node open.mjs codex gull
```

Gull Point used 21,650 tokens and Breakwater Bay used 98,155. Both had a target of 20,000. These numbers include cache reads. [See the original runs and checks](https://opentoken2.vercel.app/compare/checks).

### Improve an existing game

Use `node solo.mjs` to choose an edit. This command gives your coding app the starter code. To add two-player mode to Breakwater Bay, run

```sh
node solo.mjs claude bay match
```

| App | Starter | Change |
| --- | --- | --- |
| `codex` or `claude` | `gull` or `bay` | `line` to preview a bounce, `retry` to repeat a shot, or `match` for two players |

## Before the build starts

For either command, you choose the model, token target and whether to list the result for [public playtesting](https://opentoken2.vercel.app/compare/open). Read the exact request, then enter the confirmation phrase to start or press Enter to cancel. No unattended approvals.

## What leaves the computer

After approval the script checks the CLI login and asks OpenToken to reserve one public build. It sends the preset, model, token target, approval and playtesting choice. The script compares the returned build settings and starter hash with its local copy of the approved settings and SHA-256. It constructs the instructions locally.

The coding app starts in a fresh temporary directory. Codex returns a page in one answer. Claude Code can edit a single temporary page with the included project tools. Your local CLI settings can affect its behavior. Use a configuration you trust. The script sends usage during the run and the finished HTML to OpenToken. It does not send your subscription login, CLI logs, working tree or browser votes to OpenToken.

The build and usage are public under a guest name even when you skip the playtesting list. Usage is reported by the local worker and includes cached tokens. A failed or stopped run can leave a public receipt. There is no browser stop button. If the response is interrupted, check the printed link before running again.

## Check the download

| File | SHA-256 |
|---|---|
| [open.mjs](open.mjs) | `dca8fbb1650800528ca6d9d3fe7f210a85fb46b0963ece6660b111cddde47bb2` |
| [solo.mjs](solo.mjs) | `d554fc5fb7ac4ad219c4a4712af34f2d32e15a56edcc42c7014bf7a812ff30fd` |

To compare a hosted script without executing it, run these commands in this folder.

```sh
curl -qfsS https://opentoken2.vercel.app/open.mjs -o downloaded-open.mjs
cmp open.mjs downloaded-open.mjs
curl -qfsS https://opentoken2.vercel.app/solo.mjs -o downloaded.mjs
cmp solo.mjs downloaded.mjs
```

With Python 3 and Node.js 20.3+ on macOS or Linux, the following tests exercise consent, cancellation, login, starter integrity, the blank starting file and one-time submission with an isolated test CLI. They make no provider calls.

```sh
OPEN_GAME=1 node test.mjs
node test.mjs
```

To compare two HTML files without publishing either one, use [OpenToken Compare](https://github.com/monterey-ai-labs/opentoken-compare).
