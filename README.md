# Build a game or prototype in one terminal session

[Play both Tiny Golf starters](https://opentoken2.vercel.app/compare), then try to beat one with a fresh build or a single change in your own Codex or Claude Code. You get a public game, a usage receipt and a blind comparison to share. No OpenToken account or pairing code.

You can also [build a ski race, a practice green or an interactive robot](#build-a-standalone-prototype) from a blank file.

**This uses your subscription and publishes code.** The token target can be exceeded. A CLI may report usage only when it finishes. During a quiet build, the terminal shows elapsed time when OpenToken replies, first after about 15 seconds and then about once a minute. Keep the terminal open and press Ctrl+C to stop. Any usage up to that point still counts.

## Review and run

Use Mac or Linux with Node.js 20.3 or newer and the stock CLI already signed in to your subscription. Run from a trusted directory. Inspect [open.mjs](open.mjs), [solo.mjs](solo.mjs), [preset.mjs](preset.mjs), [Gull Point](gull.html) and [Breakwater Bay](bay.html) first. The three scripts use only Node built-ins.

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

[Play a real run against Gull Point](https://opentoken2.vercel.app/compare?left=1fe9f603-01fd-463e-a32e-2412c7d1ebd9&right=starter-bank-gull). [See the resulting game and token breakdown](example/) when you’re done. We built both entries.

### Try the weekly challenge

Build a fresh game with `open.mjs` and opt into public playtesting. After publication, share the **Try both games blind** link with players. Use the separate `#score` link to check eligibility and follow the vote against the original starter, even if you also played a rematch.

The goal is to win more than half of all votes from at least three ballots in one week, using fewer tokens than the starter. Ties and “neither” count toward the total. The terminal reports usage including cache reads. Beat 21,650 tokens for Gull Point or 98,155 for Breakwater Bay. Votes reset Monday UTC.

Scorecards require a final count on a new, listed terminal run. A listed game stays in rotation for up to seven days. Terminal totals are self-reported, and a reported zero for cache reads may mean the app did not supply that detail.

### Improve an existing game

Use `node solo.mjs` to choose an edit. This command gives your coding app the starter code. To add two-player mode to Breakwater Bay, run

```sh
node solo.mjs claude bay match
```

| App | Starter | Change |
| --- | --- | --- |
| `codex` or `claude` | `gull` or `bay` | `line` to preview a bounce, `retry` to repeat a shot, or `match` for two players |

## Before the build starts

For either Tiny Golf command, choose the model, token target and whether to list the result for [public playtesting](https://opentoken2.vercel.app/compare/open). Read the exact request, then enter the confirmation phrase to start or press Enter to cancel. No unattended approvals.

## Play a Tiny Golf rematch

After a blind match with someone else’s Tiny Golf game, pick **Build a reply**. Copy the command from that page. The optional `--against` flag takes the public game ID shown in the command. You can use it with either Codex or Claude Code.

Your app starts with the original request and a blank file. The terminal uses the ID locally to print an additional comparison link when your game is ready. It never sends the opposing game or its ID to your coding app. Send the rematch link back so other players can judge both entries in random order.

Each link works while both games are available. You also get a comparison against the original. Optional public playtesting uses that pair.

## Build a standalone prototype

On a phone, [choose one of the five projects below](https://opentoken2.vercel.app/start#build) and select **Use my app**. Review the request in ChatGPT or Claude, send it on your plan, then bring the HTML back to try it privately. You can publish a link when you’re ready. Only terminal builds report token usage to OpenToken.

Choose a starter request below and inspect [preset.mjs](preset.mjs) before running it. OpenToken starts with a blank file and publishes a separate prototype and usage receipt as a guest. The original project and its repository stay unchanged. The terminal asks for your model, token target and explicit approval. Press Enter at the confirmation prompt to cancel.

| Project | Request | Command |
|---|---|---|
| [First Chair](https://opentoken2.vercel.app/tokens#build=first-chair) | Race a ghost of your best ski run | `node preset.mjs codex first-chair` |
| [Carry](https://opentoken2.vercel.app/tokens#build=carry) | Try a crosswind and replay the shot | `node preset.mjs codex carry` |
| [Open A3](https://opentoken2.vercel.app/tokens#build=a3) | Move a robot finger joint | `node preset.mjs codex a3` |
| [Pico](https://opentoken2.vercel.app/tokens#build=pico) | Pose a robot and make it wave | `node preset.mjs codex pico` |
| [Stride](https://opentoken2.vercel.app/tokens#build=stride) | Scrub through a folding phone case animation | `node preset.mjs codex stride` |

For Claude Code, change `codex` to `claude`. You can share the project link with someone who wants the same task. The link carries only the project ID. Each request is built into the local script. The server can’t add project code or instructions to it.

### Challenge another build

On a public result, choose **Challenge this build**. [Try a First Chair challenge](https://opentoken2.vercel.app/tokens#challenge=v1.first-chair.f4ccbb45-96ae-485a-bbc9-ee343d7b807b). You can check the other version before you decide to build. Choose **Share challenge** to send the fixed task and the public build ID to a friend.

```sh
node preset.mjs codex first-chair --against f4ccbb45-96ae-485a-bbc9-ee343d7b807b
```

After your new build finishes, the terminal prints a blind comparison link. Send it back to see which version people prefer. The other build might have used a different request or model. The command uses its ID locally for the comparison URL. Your coding app works from a blank file. Both builds need to stay public on the same project for the comparison to work.

## What leaves the computer

After approval the script checks the CLI login and asks OpenToken to reserve one public build. It sends the preset, model, token target, approval and, for Tiny Golf, your playtesting choice. It checks the returned settings against what you approved and verifies the SHA-256 of any starter file. It constructs the instructions locally.

The coding app starts in a fresh temporary directory. Codex returns a page in one answer. Claude Code can edit a single temporary page with the included project tools. Your local CLI settings can affect its behavior. Use a configuration you trust. The script sends usage during the run and the finished HTML to OpenToken. It does not send your subscription login, CLI logs, working tree or browser votes to OpenToken.

The build and usage are public under a guest name even when you skip the playtesting list. Usage is reported by the local worker and includes cached tokens. A failed or stopped run can leave a public receipt. There is no browser stop button. If the response is interrupted, check the printed link before running again.

## If publication is interrupted

The terminal retries sending the finished result after temporary network errors. These attempts reuse the exact result and never start a second coding session. Check the printed build link before retrying the command. A response can get lost after publication succeeds.

If delivery stays unconfirmed and a complete prototype is available, the terminal can offer to save a private text file in the current folder. Press Enter to skip. Choose yes to keep a new `opentoken-game-….txt` or `opentoken-prototype-….txt` file with JSON fields `source` and `receipt`. The receipt can be missing. This option is unavailable if the local check finds signs of credentials or private paths.

Review the source before running or sharing it. To recover a game you trust, copy the decoded HTML into a new file. You can preview it in [Tiny Golf Open](https://opentoken2.vercel.app/compare/enter). Uploading the HTML separately creates a new public entry without the original run’s token receipt.

## Check the download

| File | SHA-256 |
|---|---|
| [open.mjs](open.mjs) | `56da22e26bf93ec42e8031ad361a1ee36d21ec8c5252663477274dc1da332b2e` |
| [solo.mjs](solo.mjs) | `c65f6bb15356d0fefa119e883713ad0185fbc80a5e337a2e821dd804a7b5348d` |
| [preset.mjs](preset.mjs) | `a18dbe3ec8c20a03cbdc13d31f42045fa7ee5f20409080b20891814bb1b2e567` |

To compare a hosted script without executing it, run these commands in this folder.

```sh
curl -qfsS https://opentoken2.vercel.app/open.mjs -o downloaded-open.mjs
cmp open.mjs downloaded-open.mjs
curl -qfsS https://opentoken2.vercel.app/solo.mjs -o downloaded.mjs
cmp solo.mjs downloaded.mjs
curl -qfsS https://opentoken2.vercel.app/preset.mjs -o downloaded-preset.mjs
cmp preset.mjs downloaded-preset.mjs
```

With Python 3 and Node.js 20.3+ on macOS or Linux, the following tests exercise consent, cancellation, login, starter integrity, the blank starting file, interrupted delivery and optional local recovery with an isolated test CLI. They make no provider calls.

```sh
PRESET_DEMO=1 node test.mjs
OPEN_GAME=1 node test.mjs
node test.mjs
```

To compare two HTML files without publishing either one, use [OpenToken Compare](https://github.com/monterey-ai-labs/opentoken-compare).
