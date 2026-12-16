# MAMA Cartoon Studio — Agent Pipeline Specification (v0.4)

এই নথি বাস্তব backend তৈরির implementation contract। UI-র agent profile-গুলো এখনো execution agent নয়।

## লক্ষ্য A: Story → Video
1. Intake: story, target duration, aspect ratio, language, selected character IDs, allowed asset library.
2. Story planner: beat sheet, scene list, continuity notes; user approval.
3. Character resolver: exact saved character identity/version; reject missing or unlicensed models.
4. Scene/layout workers: environment, props, lighting, shot/camera plan.
5. Performance workers: body acting, facial acting, gesture timing; rig compatibility checks.
6. Dialogue workers: script, TTS provider adapter, audio alignment and phoneme/viseme cues.
7. Timeline assembler: ordered clips, transitions, audio, subtitles and soundtrack.
8. QA loop: identity drift, missing dialogue, clipping, frame continuity, duration and audio checks; bounded retries.
9. Render workers: render farm queue, proxy preview, final MP4/H.264 export, progress and resumable jobs.

## লক্ষ্য B: Video → Recreation
1. Secure upload to object storage; validate size, codec, duration and user rights confirmation.
2. Decode video into timestamped frames and audio; preserve source timebase.
3. Vision analysis: shot boundaries, scene changes, people/character tracks, poses, expressions, gestures, props and occlusions.
4. Camera analysis: framing, focal movement, camera motion and cuts.
5. Audio analysis: speech transcription, speaker segmentation, timing and sound events.
6. Retarget motion to the user's selected rig; map expression and hand/body gestures; preserve identity.
7. Rebuild backgrounds/props and assemble a timestamp-aligned scene timeline.
8. Compare rendered frames/audio against reference; report uncertainty and repair mismatches.
9. User review and final render.

## Orchestration model
Use a durable job queue and a small number of worker pools with role-specific prompts/tools. “1,000 agents” means up to 1,000 logical task profiles/assignments, not a requirement to run 1,000 separate LLM processes concurrently. Enforce concurrency, per-provider budgets, retry limits, idempotency keys, cancellation, audit logs and per-user quotas.

## Required backend services
- Auth + project/character metadata database.
- Private object storage for uploads, GLB assets, audio and renders.
- Queue/orchestrator with job and task state machine.
- Vision/motion/audio model adapters (credentials held server-side).
- Blender or equivalent headless 3D render workers; FFmpeg for media assembly/encoding.
- WebSocket/SSE progress events and signed download URLs.

## Honest current status
v0.4 frontend supports local story-to-storyboard planning and local reference-video metadata intake that creates provisional editable shot cards. It does NOT upload/analyze video, run AI agents, animate 3D characters, synthesize voice, lip-sync, or render MP4. No real 3D character model is bundled. Do not mark jobs completed until a real worker reports completion.
