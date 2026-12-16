# Agent Tool Contract

Agents must call typed, allowlisted tools—not arbitrary shell commands or hidden UI clicks.

## Initial tool registry
- `project.get_state`
- `character.list`
- `character.get`
- `character.create_record`
- `character.request_protected_edit`
- `scene.create_draft`
- `timeline.add_clip`
- `camera.set_shot`
- `audio.attach_track`
- `render.enqueue_local`
- `export.prepare`

## Command envelope
```json
{
  "commandId": "uuid",
  "agentProfile": "story-analysis-0001",
  "tool": "scene.create_draft",
  "projectId": "project-uuid",
  "args": {},
  "requiresApproval": true
}
```

## Mandatory safeguards
1. Validate tool name against registry.
2. Validate arguments against a JSON schema per tool.
3. Check project and asset permissions.
4. Character/world identity changes require approval.
5. Record before/after state and actor in audit log.
6. Support undo by applying a compensating command; do not erase audit history.
7. Idempotency key prevents duplicate execution.
8. Long jobs use a queue and explicit status transitions.
9. Never execute arbitrary code, shell, SQL supplied by an agent, or unrestricted browser automation.
10. User can pause/cancel a workflow.

## Workflow states
`draft → planned → awaiting_approval → queued → running → quality_check → completed`
Failure states: `blocked`, `failed`, `cancelled`.

## 1,000 profile model
Profiles are metadata/configuration entries grouped by specialty. They are not 1,000 always-on processes. A scheduler selects a profile for a task and runs it using available local or free-tier compute. Concurrency must be capped by actual resources.
