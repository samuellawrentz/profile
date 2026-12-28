---
title: "Rewriting kron in Blood, and How I Work With My Agents"
date: 2026-12-28
path: /blog/kron-rewritten-in-blood/
published: true
heroImage: ./header.webp
tags: [blood, kron, agents, cli, video]
description: kron v1.0.0 is a rewrite of my Rust cron tool in Blood. How the port got slimmed down, what the numbers say, and how Jasper, Boat, Claude and Codex shipped it with a Bloodshot launch video in one morning.
---

I started [kron](/blog/kron-cron-that-tells-you-what-happened/) back in March because cron runs in the dark. A job fails at 3am, and you find out days later, if you find out at all. kron is nothing but cron that remembers. It keeps the stdout, stderr, exit code and duration of every run, and pings Telegram, Slack or a webhook when something breaks. The last Rust release was v0.6.2 in June.

Today [kron v1.0.0](https://github.com/samuellawrentz/kron/releases/tag/v1.0.0) shipped, rewritten in [Blood](https://github.com/anomalyco/blood) 0.0.25. And the launch video was written in Blood too. All of it happened in one morning, with me mostly on my phone.

## The first port was too fat

The first Blood port came out at around 5.2k lines. A lot of that was Rust habits carried over by hand, like a custom `clap.blood` that imitated `clap`, and ports of other Rust crates. My reaction was basically "too much for a kron rewrite, slim it down right now".

So it got slimmed down:

- English-to-cron schedules were dropped. A schedule is now five cron fields or an alias like `@daily`. Jobs saved by the Rust version still run.
- The `clap.blood` emulator was replaced with Blood's own `std.cli`.
- TOML, logging, time and tables moved to Blood's `std` and `pkg` instead of hand-ported code.

The final rewrite is 2,519 lines of app code, 3,029 including 510 lines of tests.

## Rust vs Blood

| | Rust v0.6.2 | Blood v1.0.0 |
|---|---|---|
| App code | 2,881 lines (`src/`) | 2,519 lines |
| Tests | 973 lines (`tests/cli.rs`) | 510 lines |
| Release binary | 6.80 MB | 6.95 MB |
| Cold release build | ~60s | ~19s |

The Blood binary is slightly bigger, but it builds about three times faster from cold. The release build uses `BLOOD_CPU=generic` so it runs on older CPUs too, and it links only against libc and libm.

For checking, it went through `blood check`, `blood lint` (0 findings), 36/36 Blood unit tests, and all 28/28 of the existing Rust CLI integration tests, run against the Blood binary with `KRON_BIN`.

## The honest trade-offs

Two things changed that you should know about.

1. **Alerts need `curl`.** Alerts go out through `curl` and use the system's TLS, instead of a TLS stack bundled into the binary. Scheduling, history and logs still need nothing else.
2. **No Intel Mac.** Blood 0.0.25 ships prebuilt toolchains for linux-x86_64, linux-arm64 and macos-arm64, so Intel Macs are out.

[PR #13](https://github.com/samuellawrentz/kron/pull/13) moved the Blood code to the repo root and removed the Rust files. Then GitHub Actions built all three targets and published the release.

## How we work

I don't type most of the code anymore. I direct from voice calls, my desktop and my phone. Jasper, my engineering agent, breaks the work down, manages the repos, PRs and releases, and hands the actual coding to disposable [Boat](https://boat.dev) microVMs. Each job gets a fresh sandbox, so nothing piles up on a long-running VPS.

The models are split by job. Claude Opus writes the code, after reading Blood's `SKILL.md` and the `std`/`pkg` docs first. Codex does the adversarial review. On the slimmed port, Codex found 5 real issues, and all 5 were fixed before merge. Two of them were schedule bugs that would have quietly changed when a job fires. Write fast, then review hard, same as before.

## The video looked like slides

For the launch I wanted a 10 second teaser, rendered in code with [Bloodshot](https://github.com/anomalyco/bloodshot). A separate Boat sandbox ran Codex Astra (`gpt-6.3-astra`) to build it.

The first version was technically fine and visually boring. It looked like presentation slides, so I called it out, "make the video cinematic.. now it is just like presentation slides".

The second pass is `kron_cinema.blood`, 523 lines of Blood. It uses Bloodshot's 3D camera with a custom shader world, depth of field, a rotating mechanical ring, a light-streak transition and a glassy terminal panel showing a backup fail with exit 1. The sound is layered and procedural. One continuous shot, 1080p, 30fps, 48kHz stereo, rendered headless on CPU.

The mascot got the same treatment. The Clockwork Owl went crimson for Blood, and then the basic flat arrow it was sitting on got replaced with a machined clockwork arrow.

Repo is [here](https://github.com/samuellawrentz/kron), site is [krontab.xyz](https://krontab.xyz/).

*Cron, but it tells you what happened. Now written in Blood.*
