# NOBEL Mission Board — Session Contract

This app is a UI/workspace layer. It must not replace the Hermes/NOBEL chat engine.

## Existing Hermes endpoints discovered from `nobel-chat` v0.41

- WebSocket RPC: `/api/ws`
- Create session: `session.create`
- Submit prompt: `prompt.submit`
- Busy-turn steering: `session.steer`
- Interrupt: `session.interrupt`
- Status: `session.status`
- Commands: `commands.catalog`, `command.dispatch`, `slash.exec`
- Attach image: `image.attach`
- Plugin media: `/api/plugins/nobel-chat/file?path=...`
- Session recovery helper: `/api/plugins/nobel-chat/leaf?sid=...`
- Full fork-family transcript: `/api/plugins/nobel-chat/thread?sid=...`

## Persistence rules

1. The UI stores only an anchor session id and page/workspace preferences in browser storage.
2. Conversation truth stays in Hermes `state.db` through the existing gateway/session APIs.
3. On reload, resolve `leaf`, then request `thread` to recover compaction forks.
4. If a turn is busy and WebSocket drops, do not create a new brain/session. Reconnect, resolve leaf, then poll/read thread.
5. Never put API keys/passwords/card data into frontend state, localStorage, Git, Vercel env, screenshots, or logs.

## Deployment boundary

- Local/Funnel preview is safe for UI review.
- Vercel deployment is safe only as a static UI unless it is hosted behind the same Hermes API origin or has an explicit backend proxy with auth.
- GitHub/Vercel account auth is a human/device OAuth gate unless a valid token is already in the broker/vault.
