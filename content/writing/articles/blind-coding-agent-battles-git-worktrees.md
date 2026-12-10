---
title: "Blind Coding Agent Battles in Git Worktrees: What I Learned Building Agent Duel"
titleLink:
  text: "Agent Duel"
  href: "https://agentduel.com"
date: "2026-12-06"
excerpt: "Public coding benchmarks rarely match your own repository. Agent Duel runs two coding models on the same task in separate Git worktrees and asks you to vote before it reveals which is which. Here is how it works, and what it took to make it run on Windows and cost less."
published: true
tags: ["llm-evaluation", "coding-agents", "agent-duel", "git-worktrees", "windows"]
---

**The most reliable way to compare coding models on your own codebase is to give two of them the same task from the same commit, keep their edits apart in separate Git worktrees, and judge the results before you know which model wrote which.** That is the idea behind [Agent Duel](https://agentduel.com), an open-source desktop app I work on at Bottomless (YC W19). The source is on [GitHub](https://github.com/bottomless/agent-duel).

## Why public leaderboards don't match your repository

A model that tops a benchmark can still be the wrong pick for your project:

- **The harness matters.** The same model behaves differently depending on its tools, how much of a file it may read, and what gets dropped when the context fills up.
- **Real work is multi-turn.** Benchmarks mostly grade one attempt. In practice you send a follow-up, the tests break, and the agent has to recover.
- **Real projects are messy.** Monorepos, huge `node_modules` folders, custom build steps and different operating systems are exactly what benchmark containers strip away.

## How a battle works

1. You describe a real task in your repository once.
2. Two models are drawn at random. Both get the same prompt, tools and instructions, and each works in its own Git worktree, so their edits never collide.
3. You review both diffs and preview or test each version.
4. You vote for A, B or a tie without knowing which model is which.
5. The models are revealed, and the winning version carries over into your repository and chat.

Both sides share the harness and the starting commit, so the vote is about the code, not the brand. Votes feed a public [leaderboard](https://agentduel.com/leaderboard).

## When a run fails, find the layer that broke

"The model failed" is often the wrong conclusion. Before blaming the model, I check four layers:

| Layer | What breaks | How to tell |
| --- | --- | --- |
| Model | Wrong logic, invented APIs, ignored constraints | Read the diff, run the tests |
| Harness | Broken tool definitions, context compaction dropping the original task, tool calls stuck in a loop | Per-step event logs |
| Machine and OS | Slow Git and file copies, child processes that outlive the run, path and line-ending differences | Timings per stage, process cleanup checks |
| Measurement | Model names leaking before the vote, crashed runs silently left out of win rates | Randomized sides, failure rates reported next to win rates |

The last row is easy to get wrong. If you only count battles that finished, a model that crashes often can end up looking better than one that always finishes.

## Most of the Windows bugs were in the third row

When I ported Agent Duel to Windows, almost nothing that went wrong was the model's fault:

- **Copying the project was slow.** macOS and Linux can clone files almost for free. Windows copies them one by one, with Defender scanning each file. On a project with about 10,000 files in `node_modules`, preparing each side took around 25 seconds on the first turn and about 17 seconds on every later message. Copying with robocopy and skipping folders whose contents hadn't changed brought the later refreshes down to about a second.
- **Stopping a run didn't stop everything.** Git Bash breaks the Windows parent-process chain, so killing the agent's shell could leave a dev server it had started still running. Now every process the agent starts goes into a Windows Job Object, and stopping a run terminates the whole job.
- **A Turkish folder name broke the whole battle.** A project path containing "ş" went into an HTTP header without encoding, and the battle never started. Encoding the path fixed it.
- **Line endings changed behind the user's back.** Applying the winning version wrote files straight from Git's object store and skipped Git's line-ending conversion, so files with Windows line endings came back with Unix ones. Writing them through Git's normal checkout path fixed it.

None of these show up on a leaderboard, but any of them could decide a battle.

## Cost: keep the prompt cache warm

Two agents per task means every battle costs twice as much as a normal chat. I cut the inference cost per chat by about a third by fixing two things:

- **Prompt changes that broke the cache mid-chat.** Providers cache the beginning of a prompt and charge much less to reuse it, but only if that beginning is exactly the same as last time. Parts of our prompt changed between turns, so long chats kept paying full price. Keeping that part stable fixed it.
- **Stale tool output.** Old file reads and command output stayed in the context long after the agent stopped needing them. Pruning them made every later request smaller.

## Rubric evals and blind battles

For smaller, repeatable checks I also built [EvalForge](/projects#evalforge), which versions prompts and scores outputs against weighted rubrics. Rubric evals catch regressions quickly. Blind battles on a real repository tell you which model you would actually want to keep working with.
