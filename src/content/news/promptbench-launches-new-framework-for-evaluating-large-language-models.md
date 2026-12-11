---
title: "PromptBench Launches New Framework for Evaluating Large Language Models"
description: "Foxxe Labs introduces a powerful new tool for evaluating LLMs with advanced prompt engineering and adversarial testing capabilities."
publishDate: 2026-12-11
category: "Research"
tags: ["AI Research", "LLM Evaluation", "Prompt Engineering"]
source: "GitHub"
sourceUrl: "https://github.com/microsoftarchive/promptbench"
significance: "high"
entities: ["PromptBench", "Large Language Models", "LLM Evaluation", "Microsoft", "BenchLM"]
irishEuAngle: false
updates: []
draft: false
---

## PromptBench: A Comprehensive Tool for Evaluating Large Language Models

Foxxe Labs has introduced PromptBench, a Pytorch-based Python package designed to evaluate Large Language Models (LLMs) with advanced features for prompt engineering and adversarial testing. This tool provides researchers with user-friendly APIs to conduct comprehensive evaluations on LLMs, supporting a wide range of datasets and models.

## Advanced Prompt Engineering Methods

PromptBench includes several prompt engineering methods such as Few-shot Chain-of-Thought, Emotion Prompt, and Expert Prompting. These methods allow researchers to explore how different prompting strategies affect model performance, offering deeper insights into model behavior and capabilities.

## Adversarial Attacks and Robustness Evaluation

One of the standout features of PromptBench is its integration of prompt attacks to simulate black-box adversarial prompt attacks on models. This allows for the evaluation of model robustness against adversarial inputs, providing a critical measure of security and reliability in real-world applications.

## Dynamic Evaluation and Efficient Sampling

PromptBench also integrates the dynamic evaluation framework DyVal, which generates evaluation samples on-the-fly with controlled complexity. Additionally, it includes the efficient multi-prompt evaluation method PromptEval, which requires sampling only 5% of the data to reduce the error between estimated and actual performance to around 2%.

## Support for Diverse Datasets and Models

PromptBench supports a wide array of datasets including GLUE, MMLU, BIG-Bench Hard, GSM8K, SQuAD V2, IWSLT 2017, UN Multi, CSQA, Numersense, QASC, Last Letter Concatenate, and multi-modal datasets such as VQAv2, NoCaps, MMMU, MathVista, AI2D, ChartQA, and ScienceQA. It also supports various language models like google/flan-t5-large, databricks/dolly-v1-6b, Llama2 series, vicuna-13b, vicuna-13b-v1.3, Cerebras/Cerebras-GPT-13B, EleutherAI/gpt-neox-20b, Google/flan-ul2, phi-1.5, and phi-2. For multi-modal models, it supports BLIP2, LLaVA, Qwen-VL, Qwen-VL-Chat, and InternLM-XComposer2-VL.

## Benchmarking and Leaderboard Insights

In parallel, BenchLM, the LLM leaderboard, tracks 1193 models and 864 benchmarks as of December 11, 2026. Notable models include Claude Fable 5.2 with a score of 93.3 (90% interval: 88.5 – 98.0), Gemini 4 Neon with a score of 92.5 (90% interval: 88.3 – 96.8), and GPT-6.2 Astra with a score of 91.3 (90% interval: 87.0 – 95.6). These benchmarks provide a clear picture of current model performance and set the stage for future advancements in the field.

---
**Source:** [GitHub](https://github.com/microsoftarchive/promptbench)