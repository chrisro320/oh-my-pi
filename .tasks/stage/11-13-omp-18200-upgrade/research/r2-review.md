# r2-review

派工池每份報告的原文，由 tasks 擴充自動存檔；證據請在 TASK.md 查證後另寫。

<!-- item r2-review#1 e4988a4cbc6da770 -->
## r2-review#1 · success

{
  "type": [
    "findings"
  ],
  "title": "Keep the role-advertisement prefix stable across resume",
  "body": "When a session has per-call model selection enabled and another instance changes a configured model role or allowlist before that session is resumed, `#restorePromptSurface()` derives the advertisement from the new settings instead of restoring the surface that generated the cached request. The upstream `PromptSurface` freezes it only for the lifetime of one process, and both the task and eval descriptions consume that re-derived advertisement, so the first resumed request changes the provider tools prefix and loses the existing prompt cache. The former gate already exercises this exact changed-grant/resume scenario without a model mention, but this new `0083` guard skips it for 18.20.0; preserve the last published advertisement across resume and run that scenario for the candidate as well.",
  "priority": 1,
  "confidence": 0.99,
  "file_path": "patches/verify-model-mention-surface-resume.ts",
  "line_start": 403,
  "line_end": 405
}

<!-- pool-summary 2c1ef4169afbace8 -->
## 池彙總（r2-review）

Pool `r2-review` completed (1 item(s), 1 batch(es)).

## r2-review-1-b1 · agent `r2-review-1` · failed
- [r2-review#1] failed — # Review: R2 (chain 4–8: persistent-prefix-resume, 0046, 0069, 0074, image-disp…

{
  "r2-review#1": {
    "type": [
      "findings"
    ],
    "title": "Keep the role-advertisement prefix stable across resume",
    "body": "When a session has per-call model selection enabled and another instance changes a configured model role or allowlist before that session is resumed, `#restorePromptSurface()` derives the advertisement from the new settings instead of restoring the surface that generated the cached request. The upstream `PromptSurface` freezes it only for the lifetime of one process, and both the task and eval descriptions consume that re-derived advertisement, so the first resumed request changes the provider tools prefix and loses the existing prompt cache. The former gate already exercises this exact changed-grant/resume scenario without a model mention, but this new `0083` guard skips it for 18.20.0; preserve the last published advertisement across resume and run that scenario for the candidate as well.",
    "priority": 1,
    "confidence": 0.99,
    "file_path": "patches/verify-model-mention-surface-resume.ts",
    "line_start": 403,
    "line_end": 405
  }
}
Transcript: history://r2-review-1 · full output: agent://r2-review-1

Pool queue drained.
