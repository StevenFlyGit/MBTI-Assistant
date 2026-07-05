# Leader UI/UX Handoff

Status: COMPLETE
Completed: 2026-07-05 03:14:00 +08:00

## Visual Direction

Use "clear personality companion": light background, soft glass panels, rounded but controlled 8px radius, crisp typography, and trait-coded accents. Avoid heavy cyberpunk, large gradients, or noisy decoration. The app should feel like a calm desktop utility with a little character.

Style mix from design-master: Minimal Swiss + Neo-Natural, with a restrained Y2K glass/2.5D touch for the assistant avatar only.

## Design Tokens

Colors:
- `--color-bg`: `#f6fbf8`
- `--color-surface`: `#ffffff`
- `--color-surface-soft`: `#eef8f2`
- `--color-text`: `#18211d`
- `--color-muted`: `#5d6d64`
- `--color-border`: `#d8e7de`
- `--color-primary`: `#2f8f71`
- `--color-primary-ink`: `#ffffff`
- `--color-warning`: `#b97710`
- `--color-error`: `#c2413a`
- `--color-focus`: `rgba(47, 143, 113, 0.28)`

Axis colors:
- E/I social energy: `#ffb86b` / `#7aa7ff`
- S/N information: `#64c27b` / `#a68cff`
- T/F decision: `#5eb7c7` / `#ff8aa8`
- J/P lifestyle: `#d6a64f` / `#8bd3c7`

Typography:
- Use system Chinese stack: `"Microsoft YaHei UI", "Segoe UI", system-ui, sans-serif`.
- Type scale: 12, 13, 14, 16, 20, 28.
- Use 0 letter spacing.

Spacing:
- 4, 8, 12, 16, 20, 24.

Radius:
- Controls/cards: 8px.
- Pills: 999px.

Shadow:
- Soft: `0 10px 28px rgba(34, 64, 48, 0.12)`.
- Avatar: `0 16px 34px rgba(33, 88, 67, 0.18)`.

Motion:
- UI transitions: 160-220ms ease-out.
- Assistant idle float: 3s alternate transform translateY(-4px) rotateX/rotateY small values.
- Respect `prefers-reduced-motion: reduce`.

## MBTI Icon System

Single-letter icon:
- Each letter is a compact square/rounded tile with a top highlight strip, one letter, and a short Chinese label.
- Letters inherit axis color variables, e.g. E/I from social energy.
- Use CSS classes, not images.

Four-letter avatar:
- A 2x2 cluster of letter tiles with slight Z-depth shadows.
- Default first-use avatar uses letters `M B T I` and neutral green/teal palette.
- Known MBTI avatar uses type letters, axis colors, and a small "今日" task badge when a daily task exists.

## Screen UX

Floating assistant:
- Size can increase modestly from 210x132 to about 240x180.
- Main area is the avatar. Secondary compact actions: "我的 MBTI", "观察记录".
- Clicking avatar:
  - If today's task exists, show inline task panel.
  - Otherwise open self window.

Self screen:
- Top summary: current avatar + MBTI/unknown state.
- Manual MBTI picker must support unknown/clear.
- Add "自然语言测评" section:
  - textarea for life/work/interpersonal description.
  - mic button for voice helper if available.
  - "分析 MBTI" button.
  - result panel with suggested MBTI, confidence, axis reasoning, accept button.
- Loading/error/success states must be visible and not block manual save.

Contacts/observations screen:
- Rename mental model from "通讯录" to "观察记录" while keeping contact/person concept.
- Person form: name/label, relation/scene, optional MBTI.
- Observation form: behavior/context textarea, category select or chips, analyze button.
- Person card shows estimated MBTI, observation count, latest tags, actions.
- Observation list under selected/editing person shows per-record analysis.
- Aggregate button analyzes all observations for that person.
- Aspiration prompt appears after analysis: "你想向这些特质靠近吗?" with trait chips and plan generation button.

LLM states:
- Config not found: show "请先在 .env 中配置 OpenAI 兼容参数".
- Testing: loading state.
- Success: provider/model reachable.
- Failure: show concise error and do not expose token.

## Accessibility

- Visible focus rings for all buttons and text inputs.
- Touch/click targets at least 38px in desktop windows; 44px where possible.
- Do not communicate MBTI axes by color alone; always show letter and label.
- `aria-live` for analysis/config status.
- Reduced motion disables idle animation and long transitions.

## Implementation Notes

Files likely touched:
- `src/main.js`: window sizing, tray menu LLM test, env/LLM IPC, data model migration.
- `src/preload.js`: expose LLM/test/analyze APIs.
- `src/renderer/index.html`, `assistant.js`: avatar and task popover.
- `src/renderer/self.html`, `self.js`: self assessment, voice helper, result accept.
- `src/renderer/contacts.html`, `contacts.js`: people/observations/analysis/plan.
- `src/renderer/mbti-switch.js`: unknown/clear state.
- `src/renderer/app.css`: design tokens, avatars, cards, states.
- `.env.example`: safe config template.

Keep the UI dense but calm. Do not introduce a landing page.
