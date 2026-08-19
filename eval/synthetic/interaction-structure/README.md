# V0.2 synthetic interaction-structure evaluation

The executable synthetic cases currently live in `packages/interaction-structure/test/` so they remain close to the implementation and run in CI.

They cover the V0.2 spec's structural acceptance surface:

- Turn grouping and conservative boundaries
- configurable TemporalSessions
- bounded many-to-many ResponseLink candidates
- optional cross-session candidates
- InteractionEpisode segmentation
- provenance / membership edges
- deterministic config-versioned IDs
- source-order preservation
- structural group-chat support
- bounded large-input behavior

No real conversation data belongs here.

A later local private developer goldset belongs under `local-data/` and must never be committed. Human validation labels are blind-first by design.
