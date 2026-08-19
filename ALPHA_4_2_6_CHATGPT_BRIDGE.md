# Alpha.4.2.6 — ChatGPT Semantic Bridge

Self-pilot development bridge for bypassing local/API-provider runtime constraints while keeping the analytical layer boundaries intact.

Flow:

1. V0.1 and V0.2 remain local and deterministic.
2. The user explicitly exports a JSON bundle containing canonical communication + V0.2 interaction structure.
3. The bundle is manually uploaded to ChatGPT. Relationship type, Self-Report and Questionnaire results are excluded from semantic inference.
4. ChatGPT returns the narrow `pbm-chatgpt-bridge-result/0.1` contract: pragmatic turn annotations plus semantic events / behavior observations / opportunities.
5. The local app validates IDs and ontology values, canonicalizes V0.3/V0.4 artifacts, and runs V0.5 locally/deterministically.

No file is uploaded automatically. The exported bundle contains raw private message text and must be handled as sensitive data.
