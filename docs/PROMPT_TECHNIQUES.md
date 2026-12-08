# Prompt Engineering Techniques Guide

PromptLab AI implements five foundational prompting techniques backed by `server/services/promptBuilder.ts` and structured specification files in `prompts/`.

## 1. Zero-Shot Prompting (`prompts/zero-shot.json`)
- **Definition:** Providing a direct task instruction without any prior examples.
- **Best For:** Summarization, general Q&A, rapid baselines, and straightforward translation.
- **Trade-offs:** Lowest token cost and authoring effort, but higher formatting variability on strict schemas.

## 2. One-Shot Prompting (`prompts/one-shot.json`)
- **Definition:** Providing a single representative input-output demonstration before the actual task.
- **Best For:** Anchoring concise single-line formats, release notes, or tone-matched translations.
- **Trade-offs:** Greatly improves format adherence with minimal token increase, though a single example can over-bias edge cases.

## 3. Few-Shot Prompting (`prompts/few-shot.json`)
- **Definition:** Supplying 2 or more curated input-output pairs so the model learns decision boundaries in-context.
- **Best For:** Multi-class routing, domain-specific entity extraction, and context-aware localization.
- **Trade-offs:** High reliability across edge cases at the cost of higher input token consumption.

## 4. Role-Based Prompting (`prompts/role-based.json`)
- **Definition:** Assigning an expert persona (Software Engineer, Data Analyst, Teacher, Career Coach, Content Writer, Technical Interviewer, or custom persona) via `systemInstruction`.
- **Best For:** Code reviews, mock technical interviews, audience-specific teaching, and executive briefs.
- **Trade-offs:** Sharpens vocabulary and analytical lens, but still requires explicit factual grounding and task constraints.

## 5. Chain-of-Thought-Inspired Step-by-Step Prompting (`prompts/step-by-step.json`)
- **Definition:** Asking the model to decompose complex tasks into transparent, user-facing sections (Key Assumptions, Step-by-Step Analysis/Calculation, and Final Concise Answer) without attempting to expose hidden private model reasoning.
- **Best For:** Capacity calculations, SQL query planning, Python debugging, and multi-constraint logic.
- **Trade-offs:** Reduces skipped constraints and surfaces assumptions for human auditing, with slightly higher output latency and token usage.
