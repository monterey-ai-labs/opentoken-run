# Can a fresh game beat Gull Point?

[Try both games blind](https://opentoken2.vercel.app/compare?left=1fe9f603-01fd-463e-a32e-2412c7d1ebd9&right=starter-bank-gull) before looking at the numbers. Both entries are ours. The OpenToken team used the public guest command to see what a player could build from scratch.

## Gull Rock

We ran `node open.mjs codex gull` from [the original download](https://github.com/monterey-ai-labs/opentoken-run/tree/9345f6d3873954668b5bb8ca4b79d83120aed02f). Codex got a blank file and the same game request as Gull Point. It couldn't see Gull Point’s code. The surrounding instructions differed. Both runs used `gpt-6.3-astra` with a target of 20,000 tokens.

The run took 3 minutes and 37 seconds. [Gull Rock](gull-rock.html) is the unedited answer. Save it and open it in a browser, then drag to aim or use the arrow keys and Space. The ball needs to bounce off one cushion before it reaches the cup.

| Run | New input | Cache reads | Output | Total |
| --- | ---: | ---: | ---: | ---: |
| [Gull Point](https://github.com/monterey-ai-labs/opentoken-compare/blob/main/runs/gull.json) | 2,737 | 6,784 | 12,129 | 21,650 |
| [Gull Rock](receipt.json) | 2,455 | 6,784 | 9,026 | 18,265 |

Gull Rock used 3,385 fewer tokens on this run. Most of that came from the shorter answer. Both counts come from the local coding app and include cache reads. Two runs tell us little about typical usage, cost or which game people will prefer.

[See the exact public HTML](https://opentoken2.vercel.app/source/1fe9f603-01fd-463e-a32e-2412c7d1ebd9) · [Build your own](../README.md) · [Check this week’s votes](https://opentoken2.vercel.app/compare?left=1fe9f603-01fd-463e-a32e-2412c7d1ebd9&right=starter-bank-gull#score) while the entry is listed.
