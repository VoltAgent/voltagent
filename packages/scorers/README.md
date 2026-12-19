# @voltagent/scorers

Re-export of the prebuilt scorer utilities used by Viteval. These scorers originate from the Viteval project and are surfaced here so VoltAgent components can depend on them without pulling the full Viteval toolchain.

```ts
import {
  scorers,
  createAnswerCorrectnessScorer,
  createToolCallAccuracyScorerCode,
} from "@voltagent/scorers";
```

When using the LLM answer and context scorers, pass evaluation text as written. For example, an answer containing `$$x^2$$` or a question about a `{{context}}` template reaches the judge without any extra escaping.
