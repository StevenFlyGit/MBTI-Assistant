# Leader Product Handoff

Status: COMPLETE
Completed: 2026-07-05 03:02:00 +08:00
Recipients: ui-ux-design-agent, full-stack-engineer-agent, qa-engineer-agent, leader

## Summary

This task upgrades MBTI Assistant from a simple local MBTI/contact recorder into a local-first desktop companion with three pillars:

1. Fresh personality-aware UI: single-letter MBTI icons, four-letter assistant avatars, clean trait-coded colors, and light motion/2.5D effects.
2. LLM-assisted self and people understanding: OpenAI-compatible `.env` config, tray config test, natural-language MBTI estimation, voice input, behavior-record analysis, aggregate MBTI estimates, and small improvement plans.
3. A broader people-observation notebook: users can record behavior notes for friends, family, colleagues, clients, leaders, service workers, new acquaintances, or strangers.

The future MBTI dataset/modeling dashboard is product/design exploration only in this phase. Do not implement it now.

## MVP Scope

P0:
- Preserve unknown MBTI as empty/unknown; never silently save empty as `ESTJ`.
- Redesign floating assistant: initial avatar is `MBTI`; after self MBTI is saved it becomes the four-letter result; updating self MBTI updates the avatar.
- Add MBTI letter/assistant visual system using CSS/SVG/HTML, not external images.
- Add `.env` OpenAI-compatible local config: `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`, optional `OPENAI_TRANSCRIBE_MODEL`.
- Add tray right-click action to test LLM config against an OpenAI-compatible chat endpoint and show success/failure.
- Add self-assessment input: typed natural-language description calls LLM and returns MBTI estimate.
- Add voice input as progressive enhancement; typed input remains primary.
- Expand contacts into people observations with multiple behavior notes per person.
- Add LLM analysis for individual observations and aggregate person MBTI estimate.
- Add aspiration/change loop: user can choose desired traits/tags, LLM creates a daily micro-plan, assistant click shows today's task.

P1:
- Search/filter contacts and observations.
- Delete confirmation or undo.
- Import/export local data JSON.
- Provider-backed speech transcription through OpenAI-compatible audio endpoint.

Out of current development:
- Dataset/modeling dashboard implementation.
- Cloud sync/accounts.
- Scientific/clinical MBTI claims.
- Heavy 3D engine integration.

## Core User Journeys

First use:
1. User sees desktop assistant made from `MBTI`.
2. User opens "我的 MBTI".
3. User chooses MBTI manually or describes themselves in natural language.
4. LLM returns a suggested MBTI with reasoning/confidence.
5. User accepts result; assistant avatar changes from `MBTI` to the selected type.

Observe another person:
1. User creates a person record with name/label and role/relation.
2. User records an observation: quote, action, expression, habit, process/status, and context.
3. User analyzes the observation.
4. LLM returns MBTI-axis tags, reasoning, confidence, and possible traits.
5. User aggregates observations to estimate the person's MBTI.

Aspire to a trait:
1. Analysis shows traits/tags.
2. User marks one or more as desirable.
3. LLM creates a small plan with daily micro-actions.
4. Clicking the desktop assistant shows today's task.

## LLM Behavior

Use OpenAI-compatible chat completions. Ask for structured JSON and validate before persisting. If parsing fails, show a readable error and keep raw response for display only.

Self MBTI result shape:

```json
{
  "mbti": "INFJ",
  "confidence": 0.72,
  "axisEvidence": {
    "E/I": "reason",
    "S/N": "reason",
    "T/F": "reason",
    "J/P": "reason"
  },
  "summary": "short Chinese explanation",
  "caveat": "MBTI is an informal self-reflection label, not a diagnosis"
}
```

Observation analysis shape:

```json
{
  "tags": ["planning-oriented", "values-harmony"],
  "axisSignals": [
    { "axis": "J/P", "lean": "J", "confidence": 0.65, "evidence": "..." }
  ],
  "summary": "short Chinese explanation"
}
```

## Voice Recommendation

MVP should ship typed input first and Web Speech-based dictation only when available. Browser speech recognition is convenient but unevenly supported, so it must be optional. Provider speech-to-text through OpenAI-compatible audio APIs is better for consistency but should be P1 because it adds audio capture/upload complexity.

## Assistant Avatar Rules

- Unknown self MBTI: avatar letters are `MBTI`.
- Known self MBTI: avatar letters are the saved type, e.g. `INFP`.
- Avatar click:
  - If today's plan task exists, show compact task popover.
  - Otherwise open "我的 MBTI" or a compact menu.
- Motion:
  - Gentle idle float/tilt only.
  - Respect `prefers-reduced-motion`.
  - No decorative animation may block interaction.

## Future Dataset/Modeling Dashboard

No implementation now.

Dataset candidates:
- User-provided Kaggle MBTI Personality Types 500 Dataset.
- Older Kaggle Myers-Briggs text-post datasets used for text classification demos.
- MBTIBench/personality NLP benchmark-style resources for evaluation ideas.

Possible scenarios:
- Research dashboard comparing user-written descriptions/observations to public MBTI-labeled text distributions.
- Axis-level feature exploration: words, behavior phrases, sentiment, topic clusters, and uncertainty per MBTI axis.
- Model playground comparing TF-IDF baselines, embeddings, topic models, and LLM-as-judge classifiers.

Why later:
- Dataset licensing/evaluation needs review.
- The current product value is the local assistant workflow, not analytics.

## Acceptance Criteria

- Unknown MBTI remains unknown unless user explicitly saves a type.
- `.env` config loads locally and can be tested from tray menu.
- Failed LLM test shows actionable error without app crash.
- Natural-language self assessment calls LLM and can populate suggested MBTI.
- Voice input works when available or clearly reports unavailable.
- Contacts support multiple observations per person.
- Individual and aggregate analyses are persisted.
- Aspiration plan persists and today's task appears from assistant click.
- Assistant avatar updates when self MBTI changes.
- Motion respects reduced-motion preference.

## Downstream Notes

UI/UX:
- Use `design-master`.
- Define clean light visual system, MBTI letter icons, 16-type avatar rules, assistant popover, self-assessment panel, LLM states/errors, observation flow, and aspiration plan UX.

Engineering:
- Choose a pragmatic technical solution before implementation.
- Favor existing Electron/local JSON architecture.
- Add helper modules for env parsing, LLM client, prompts, MBTI metadata, avatar rendering, and migration.
- Do not implement dataset dashboard.

QA:
- Test config success/failure with missing key, bad URL, bad model, and API/network error.
- Test data migration from old `mbti-data.json`.
- Validate no accidental external calls except explicit LLM actions.
