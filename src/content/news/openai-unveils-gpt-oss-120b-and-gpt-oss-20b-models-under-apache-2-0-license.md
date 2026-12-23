---
title: "OpenAI Unveils gpt-oss-120b and gpt-oss-20b Models Under Apache 2.0 License"
description: "OpenAI releases two open-source models with strong performance across key benchmarks and edge device compatibility."
publishDate: 2026-12-23
category: "Research"
tags: ["AI Models", "Open Source", "OpenAI"]
source: "OpenAI"
sourceUrl: "https://openai.com/index/introducing-gpt-oss/"
significance: "high"
entities: ["OpenAI", "gpt-oss-120b", "gpt-oss-20b", "Apache 2.0", "OpenAI o4-mini", "edge devices", "HealthBench", "tool use", "few-shot function calling", "CoT reasoning"]
irishEuAngle: false
updates: []
draft: false
---

## OpenAI Releases gpt-oss-120b and gpt-oss-20b Under Apache 2.0 License

On August 5, 2025, OpenAI announced the release of two new open-source models, gpt-oss-120b and gpt-oss-20b, under the Apache 2.0 license. These models are designed to offer strong performance across a range of tasks and are compatible with OpenAI's Responses API.

## Performance on Key Benchmarks

The gpt-oss-120b model achieves near-parity with OpenAI o4-mini on core reasoning benchmarks. It outperforms OpenAI o3-mini and matches or exceeds OpenAI o4-mini in areas such as competition coding, general problem solving, and tool calling. Additionally, it performs strongly on HealthBench, showing particular strength in health-related queries compared to OpenAI o1 and GPT-4o.

The gpt-oss-20b model matches or exceeds OpenAI o3-mini in competition coding, general problem solving, and tool calling. It is also capable of running on edge devices with just 16 GB of memory, making it suitable for deployment in resource-constrained environments.

## Technical Features

Both models use a mixture-of-experts (MoE) architecture to reduce the number of active parameters needed to process input. They also employ alternating dense and locally banded sparse attention patterns, as well as grouped multi-query attention with a group size of 8 for inference and memory efficiency. The models use Rotary Positional Embedding (RoPE) for positional encoding and support context lengths of up to 128k.

## Training and Deployment

The gpt-oss models were trained on a mostly English, text-only dataset with a focus on STEM, coding, and general knowledge. They were post-trained using a supervised fine-tuning stage and a high-compute RL stage. The models support three reasoning efforts—low, medium, and high—which trade off latency vs. performance.

## Important Note

It is important to note that the gpt-oss models are not intended to replace a medical professional and are not suitable for the diagnosis or treatment of disease.

---
**Source:** [OpenAI](https://openai.com/index/introducing-gpt-oss/)