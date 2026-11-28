# Every Import goes through an LLM, even when the page has JSON-LD

All example sources publish schema.org `Recipe` JSON-LD, so a code-only importer would cover them. We still send every Import through one path: the page's JSON-LD (if any) plus its cleaned main text go to Claude on Amazon Bedrock, which returns our Recipe structure via JSON-schema structured output; the result is validated against the shared Recipe schema.

We need the LLM anyway because JSON-LD gives Ingredients only as plain strings ("2 EL Olivenöl") while we store them split (ADR-0003), drops Ingredient Group headings ("zum Überbacken"), carries no `inLanguage`, and is absent on some sites. One path is simpler to build and test than a JSON-LD parser plus an LLM fallback. The model is Haiku 5.5 via the EU cross-region inference profile (data stays in the EU, ~$0.001–0.003 per Import); the model ID is configuration.

## Consequences

- Imports are non-deterministic; unit tests mock Bedrock, and a manual eval script checks fixtures against the real model.
- The image URL is still taken by code from JSON-LD / `og:image`, not by the model.
