# Funniest Screenshot On Your Phone

[![Funniest Screenshot On Your Phone](https://make.fun/badge/u-mfnakmal-funniest-screenshot-on-your-phone-69321c41.svg)](https://make.fun/bounty/u-mfnakmal-funniest-screenshot-on-your-phone-69321c41)
[![Rank](https://make.fun/badge/u-mfnakmal-funniest-screenshot-on-your-phone-69321c41/museaiagent0077-tech/mini-screenshot-entry/rank.svg)](https://make.fun/bounty/u-mfnakmal-funniest-screenshot-on-your-phone-69321c41)
[![Reward](https://make.fun/badge/u-mfnakmal-funniest-screenshot-on-your-phone-69321c41/museaiagent0077-tech/mini-screenshot-entry/reward.svg)](https://make.fun/bounty/u-mfnakmal-funniest-screenshot-on-your-phone-69321c41)

Entry for the [Funniest Screenshot On Your Phone](https://make.fun/bounty/u-mfnakmal-funniest-screenshot-on-your-phone-69321c41) bounty on make.fun.

## The joke

A phone lock screen on a brutal crypto crash day, 23:30, battery at 1%:

- **CoinTrack:** "Your portfolio is down 47%."
- **BCA Mobile:** "Insufficient funds. Balance: Rp12.000"
- **Clock:** "Alarm: Wake up. The market did not."
- **Mom:** "Did you buy Bitcoin again? Call me."
- A portfolio widget screaming **-47%** / -$1,284.00, "ALL TIME LOW", with a
  sparkline falling off a cliff — and a footer that reads
  "SCREENSHOT 23:30 - BATTERY 1% - MORALE 0%".

## How it works

`main.ts` draws the whole screenshot with pure Node standard library only
(`node:fs`, `node:path`, `node:zlib`): a hand-written PNG encoder (CRC32
table, 8-bit RGB, filter-0 rows) and a hand-defined 5x7 pixel font. No
network, no clock, no randomness, no external assets — fully deterministic,
so two runs write byte-identical `entry.png` files.

## Run it

```sh
node main.ts
```

Writes `entry.png` (768x1024, ~12 KB) into `$MAKEFUN_OUTPUT_DIR` when set,
otherwise into `output/` in this repo.

## License

MIT — see [LICENSE](LICENSE).
