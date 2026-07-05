# Handoff: product-design-agent

Status: COMPLETE
Completed: 2026-07-05 02:37:50 +08:00
Recipients: ui-ux-design-agent, full-stack-engineer-agent, qa-engineer-agent, leader

## Summary

MBTI Assistant should ship first as a lightweight, privacy-preserving desktop companion for remembering the user's own MBTI and the MBTI/context of people they know. The current repository already supports the right V0 shape: Electron desktop app, always-on-top floating launcher, tray access, local JSON persistence, "我的 MBTI" profile, and "通讯录" contact CRUD.

The product priority is to make that compact workflow trustworthy and easy to repeat, not to expand into a full personality platform yet. The most important product correction is preserving "unknown/unset MBTI" as an actual state; the current shared switch can silently turn empty MBTI into `ESTJ`.

## Evidence And Inspected Files

- `README.md`: Confirms product intent as "MBTI 的记录助手", local run steps, floating yellow launcher, tray behavior, personal MBTI page, contacts page, and local data file `mbti-data.json`.
- `package.json`: Electron-only desktop app with `npm start` and no test script.
- `src/main.js`: Creates floating launcher, self window, contacts window, tray menu, single-instance behavior, local JSON read/write, and sanitization.
- `src/preload.js`: Exposes `openSelf`, `openContacts`, `readData`, and `saveData` IPC bridge methods.
- `src/renderer/index.html` and `assistant.js`: Floating launcher with two entry actions.
- `src/renderer/self.html` and `self.js`: Self profile form with nickname, MBTI toggle, note, save status.
- `src/renderer/contacts.html` and `contacts.js`: Contact add/edit/delete form, empty state, newest-first contact list.
- `src/renderer/mbti-switch.js`: Four binary MBTI axes. Important finding: `selectValue('')` selects all left letters, so hidden value becomes `ESTJ`.
- `src/renderer/app.css`: Current visual system, responsive single-column behavior below 680px, accessible focus styling basics.

## Target Users

- Primary: Chinese-speaking MBTI-curious users who want a simple memory aid for themselves, friends, family, classmates, or colleagues.
- Secondary: People who use MBTI as lightweight conversation context and need quick recall before chatting or meeting.
- Excluded for this release: clinicians, hiring/HR decision-makers, or anyone needing scientifically validated assessment or recommendations.

## Product Positioning

MBTI Assistant is a local-first personal notebook for MBTI labels and social context. It should avoid claims that MBTI predicts behavior or compatibility. Copy should frame MBTI as a remembered preference/context tag, not a diagnosis or decision rule.

## Core Scenarios

1. User launches the app and sees a small movable desktop assistant.
2. User opens "我的 MBTI", records nickname, MBTI if known, and a short note, then receives clear save feedback.
3. User opens "通讯录", adds a contact with name, relationship, optional MBTI, and short note.
4. User later reopens contacts from launcher or tray and quickly scans, edits, or deletes a record.
5. User can leave MBTI unknown without inaccurate defaults being stored.
6. User quits or hides the app through tray behavior without losing local data.

## Prioritized Scope

P0 - Release must-haves:
- Preserve unknown MBTI. Empty/unset self or contact MBTI must remain empty until the user deliberately chooses all four axes or explicitly clears/resets the type.
- Local data persistence must be reliable across app restart for self profile and contacts.
- Contact CRUD must support add, edit, cancel edit, delete, and empty list state.
- Form constraints must remain simple: name max 24, relation max 24, note max 180, MBTI uppercase four-letter value or empty.
- App lifecycle must stay desktop-friendly: single instance, launcher hide/show, tray access to self/contacts/quit.
- UI copy must be Chinese-first and avoid overclaiming MBTI validity.

P1 - Strongly recommended:
- Add a deliberate "未填写/未知" state or clear control for MBTI selection.
- Add delete confirmation or undo to prevent accidental contact loss.
- Show save/error feedback for failed read/write operations, not only successful save.
- Improve scan utility: contact count and simple search/filter by name, relation, MBTI, or note.
- Add basic keyboard accessibility expectations for MBTI axes, form submission, cancel edit, and list actions.

P2 - Later:
- Import/export local data JSON.
- Optional contact sorting/grouping by relationship or MBTI.
- Lightweight MBTI explanations or axis descriptions.
- Optional theme/personalization after core reliability is proven.

## User Stories And Acceptance Criteria

Story: Record my own MBTI.
- Given I open "我的 MBTI", when I enter a nickname, choose MBTI axes, add a note, and save, then the data persists after closing and reopening the window/app.
- Given I do not know my MBTI, when I save without selecting one, then the app stores and displays MBTI as empty/unknown, not `ESTJ` or any inferred type.

Story: Manage contacts.
- Given I open "通讯录", when I add a required name with optional relation, MBTI, and note, then the new contact appears at the top of the list and persists after restart.
- Given an existing contact, when I click edit, change fields, and save, then only that contact changes.
- Given I start editing, when I cancel, then the form resets and no saved contact changes.
- Given I delete a contact, then the contact is removed from stored data; P1 should require confirmation or undo.

Story: Use the assistant quickly.
- Given the app is running, when I use the floating launcher or tray menu, then I can open self profile or contacts without navigating a larger app shell.
- Given I close a window, then the app hides it rather than losing data or quitting unexpectedly.

Story: Trust the data.
- Given data is stored locally, when I restart the app, then all persisted self/contact fields are sanitized but not semantically changed.
- Given invalid or missing data fields exist in `mbti-data.json`, when the app reads the file, then it falls back gracefully to valid defaults without crashing.

## Product Constraints

- Local-first only for this release; no cloud sync, accounts, analytics, or network dependency.
- Keep the product compact. Do not turn the first screen into a landing page or content-heavy education page.
- Respect the existing Electron architecture and local JSON persistence unless engineering finds a blocking issue.
- The app should remain useful in a small desktop utility window; avoid workflows that require a large dashboard.
- MBTI must be optional because users often know a person's name/context before knowing their type.

## Success Metrics

- Functional: 0 known cases where an unknown MBTI is saved as a real type.
- Functional: self profile and 20+ contacts persist across restart in manual QA.
- Usability: a first-time user can add a self profile and one contact in under 2 minutes without instructions.
- Reliability: app can close/reopen windows and toggle tray visibility repeatedly without data loss.
- Accessibility baseline: all primary controls reachable by keyboard and have visible focus/meaningful labels.

## Open Risks

- Silent MBTI defaulting is the highest product risk because it corrupts user intent.
- No test script exists, so QA and engineering need to define a lightweight validation path.
- Delete currently appears immediate; accidental deletion risk should be addressed or explicitly accepted by leader for V0.
- The current app has no explicit data backup/export story; acceptable for V0, but mention this if users may invest significant contact data.
- MBTI has sensitivity/validity concerns; copy should stay neutral and avoid using type data for judgments.

## Exact Next Actions

For ui-ux-design-agent:
- Design the unknown/unset MBTI interaction and copy for self/contact forms.
- Specify screen-level UX for contact scan, empty state, edit state, save/error feedback, keyboard behavior, and optional P1 search/delete confirmation.
- Keep pixel-level decisions aligned with the existing compact desktop utility direction.

For full-stack-engineer-agent:
- Wait for UI/UX handoff if available, then implement P0 requirements first, especially unknown MBTI preservation.
- Keep data model compatible with existing `mbti-data.json`: `mbti` should remain `''` or a valid four-letter string.
- Add focused validation or smoke-test instructions because the repo currently has no test script.

For qa-engineer-agent:
- Build the QA plan around the acceptance criteria above.
- Pay special attention to persistence, unknown MBTI, add/edit/delete, tray/window lifecycle, keyboard access, and read/write failure behavior if engineering changes it.

For leader:
- Decide whether P1 delete confirmation/search/error feedback are in this release or deferred.
- Registry already contains product agent session ID `019f2e6a-885f-72c2-a8d7-d3d4db56fe72`.
