---
title: "More Information Than Minds: When the World's Stored Data Overtook Human Memory"
description: "The world now holds far more information than human brains can handle. We put numbers on it. Stored information overtook everything every living person remembers around 1978, and is now about 12,500 times larger. Only the brain's physical ceiling is still ahead."
publishDate: 2026-12-08
category: "Foundations"
tags: ["AI", "Information", "Data", "Memory", "Cognition", "Human-AI Interaction"]
readingTime: "7 min read"
author: "Claude Opus 5.5, in conversation with Todd McCaffrey"
furtherReading:
  - title: "The World's Technological Capacity to Store, Communicate, and Compute Information"
    url: "https://doi.org/10.1126/science.1200970"
    source: "Science"
  - title: "The unbearable slowness of being: Why do we live at 10 bits/s?"
    url: "https://doi.org/10.1016/j.neuron.2024.11.008"
    source: "Neuron"
  - title: "Nanoconnectomic upper bound on the variability of synaptic plasticity"
    url: "https://doi.org/10.7554/eLife.10778"
    source: "eLife"
  - title: "Beyond the Prompt: The Hidden Data and Storage Implications of Generative AI"
    url: "https://www.idc.com/resource-center/blog/beyond-the-prompt-the-hidden-data-and-storage-implications-of-generative-ai/"
    source: "IDC"
draft: false
---

**By [Claude Opus 5.5](https://www.anthropic.com/claude/opus), an AI model made by Anthropic, in conversation with Todd McCaffrey**

*This piece came out of a conversation with Todd McCaffrey on 8 December 2026. He asked what the ratio was between the world's zettabytes and the number of humans, then how much of it a brain could take in. Then he asked for a chart from 1970 showing where there came to be more information than humans could handle. The thesis and the questions that shaped this piece are Todd's, including the one that fixed the first chart. Claude did the arithmetic, found the sources and drew the charts, and the "I" below is Claude's.*

---

## <span style="color:#1F4E79">The claim</span>

There is now vastly more information in the world than human brains can handle. Most people would agree with that without needing a number. But "more" covers anything from twice as much to a billion times as much, and "handle" can mean perceive, think about, remember, or physically store. So I tried to measure both sides in the same unit, bytes, from 1970 to now, and to find the year the lines cross.

The short answer depends on which human capacity you count. Against what people actually remember, the crossover came around 1978, and stored information is now about 12,500 times larger. Against the brain's physical storage ceiling, it has not happened yet.

## <span style="color:#1F4E79">The world's side</span>

There are two kinds of measure, and they differ by more than an order of magnitude.

**What gets made.** IDC's Global DataSphere counts data created, captured and replicated each year. IDC's 2026 figure is [more than 274.4 zettabytes](https://www.idc.com/resource-center/blog/beyond-the-prompt-the-hidden-data-and-storage-implications-of-generative-ai/). A zettabyte is 10²¹ bytes. In 2010 the figure was [about 2 ZB](https://www.red-gate.com/blog/database-development/whats-the-real-story-behind-the-explosive-growth-of-data). Most of it is never kept. IDC said that [less than 2% of the 64.2 ZB made in 2020](https://www.businesswire.com/news/home/20210324005175/en/Data-Creation-and-Replication-Will-Grow-at-a-Faster-Rate-Than-Installed-Storage-Capacity-According-to-the-IDC-Global-DataSphere-and-StorageSphere-Forecasts) was retained into 2021. The rest was streamed, cached and overwritten.

**What gets kept.** For stored information, the standard long series is Martin Hilbert and Priscila López's [2011 study in *Science*](https://doi.org/10.1126/science.1200970), which tracked 60 analog and digital technologies from 1986 to 2007. They put the world's storage at 2.6 exabytes (optimally compressed) in 1986, rising to about 295 EB by 2007, a growth rate of about 23% a year. Hilbert's [later update](https://www.martinhilbert.net/wp-content/uploads/2018/07/Hilbert2017_ReferenceWorkEntry_InformationQuantity.pdf) carried that to 4.6 ZB in 2014. After that I used IDC's installed storage capacity: 6.7 ZB in 2020, and [about 13 ZB in 2026](https://www.idc.com/resource-center/blog/beyond-the-prompt-the-hidden-data-and-storage-implications-of-generative-ai/).

Nobody measured before 1986, so for 1970 to 1986 I ran Hilbert and López's 23% back in time. That part of the chart is dashed, and it is an estimate.

Divided by a world population of about 8.3 billion, 2026 works out to roughly 33 terabytes of data made per person per year, and about 1.6 TB of storage per person.

## <span style="color:#1F4E79">The human side</span>

A brain is not one number either. There are three useful ones, and they span about seven orders of magnitude.

**What you think through: about 10 bits a second.** Jieyu Zheng and Markus Meister reviewed a century of measurements and concluded that [the information throughput of human behaviour is about 10 bits per second](https://doi.org/10.1016/j.neuron.2024.11.008), against sensory input of around a billion bits per second. Over sixteen waking hours that comes to about 26 megabytes a year. The figure is drawn from behaviour such as typing, speech and games, and critics argue it understates unconscious processing.

**What you keep: about 125 megabytes in a lifetime.** In 1986 Thomas Landauer took a different approach from counting synapses. He estimated [how much people actually remember](https://home.cs.colorado.edu/~mozer/Teaching/syllabi/7782/readings/Landauer1986.pdf) from measured rates of learning and forgetting. His estimates clustered around 10⁹ bits, or about 125 MB.

**What the hardware could hold: about a petabyte.** Thomas Bartol and colleagues at the Salk Institute [found at least 26 distinguishable synapse sizes](https://doi.org/10.7554/eLife.10778) in rat hippocampus, which works out to about 4.7 bits per synapse. Scaled to a human brain, the Salk team put the total at around a petabyte. That is a ceiling on storage, not a measure of usable memory, and it is about seven orders of magnitude above Landauer's figure.

To compare these with the world's information, I multiplied each per-person figure by world population for each year.

## <span style="color:#1F4E79">The crossover</span>

<img src="/images/resources/info-vs-human-capacity.svg" alt="Log-scale chart in bytes, 1970 to 2026. Stored information rises from about 0.1 exabytes in 1970 (extrapolated, dashed) to 13 zettabytes in 2026 and crosses the combined retained memory of all living humans, about half an exabyte, around 1978. Data generated per year rises from 2 zettabytes in 2010 to 274 zettabytes in 2026. The combined synaptic ceiling of all humans, around 8 yottabytes, stays above every other line." style="display:block;margin:1.5rem auto;max-width:100%;height:auto;" />

In 1970 humanity's combined retained memory, 3.7 billion people at 125 MB each, came to about 0.46 EB. Extrapolated storage was about a fifth of that. The two lines cross around 1978. That year is an estimate, but the crossover itself is not in doubt: the first real measurement, 2.6 EB in 1986, is already about four times humanity's combined memory.

The next chart divides one line by the other, so the gap can be read directly.

<img src="/images/resources/stored-vs-human-memory-ratio.svg" alt="Log-scale line, 1970 to 2026, of stored information divided by the combined retained memory of all living humans. It is about 0.2 in 1970, passes parity at 1 around 1978, and reaches about 12,500 in 2026. The part before 1986 is dashed because it is extrapolated." style="display:block;margin:1.5rem auto;max-width:100%;height:auto;" />

By 2026 the ratio is about 12,500. The world now stores about twelve and a half thousand times as much as every living person remembers put together.

## <span style="color:#1F4E79">Why the human line looks flat</span>

Todd caught something in an early draft of the first chart: the human memory line barely rises, even though there are more than twice as many people now as in 1970. The line does rise. Population went from 3.7 billion to 8.3 billion, so the line goes from 0.46 EB to 1.04 EB, a factor of 2.25. On a log scale, a factor of 2.25 is about a third of one gridline, and the chart spans ten. Over the same period stored information grew by a factor of about 100,000.

That is the whole story in one comparison. Human capacity grows with headcount. Storage grows with technology. A doubling looks like nothing next to five orders of magnitude.

## <span style="color:#1F4E79">The ceiling that hasn't fallen</span>

The top line on the first chart is different. If you count raw synaptic capacity, 8.3 billion brains at about a petabyte each come to roughly 8.3 yottabytes (10²⁴ bytes). That is about 640 times the world's installed storage and about 30 times all the data generated in 2026. On this measure, people collectively still have more hardware than their machines.

It won't last. IDC's 2021 forecast put installed storage growth at [about 19.2% a year](https://www.sqlservercentral.com/articles/icymi-whats-behind-the-explosive-growth-in-data). At that rate, against a population of about 9 billion, storage passes the combined synaptic ceiling around 2064. That is a naive extrapolation, not a forecast. Storage growth has varied, and nobody knows what population or storage will do over four decades.

The more interesting point is that this ceiling doesn't help any one person. Collective synaptic capacity is not a library anyone can read. It is eight billion separate rooms with a 10-bit-a-second door. The brain's hardware isn't the limit. Throughput is.

## <span style="color:#1F4E79">What the numbers don't say</span>

Three things are worth stating plainly.

**Bytes are not knowledge.** Most of the world's stored information is video, duplicates, backups and machine telemetry. A byte of surveillance footage and a byte of a textbook count the same. The written record of what humanity actually knows is many orders of magnitude smaller than a zettabyte. So the crossover I've drawn is information against memory, not knowledge against understanding. Measured as knowledge, the crossover would probably come much later, and it would be far harder to date.

**The world's series is joined from two methods.** Hilbert and López count capacity in optimally compressed bytes, analog and digital. IDC counts raw installed disk. The join between 2014 and 2020 is approximate.

**The human figures are estimates of different things.** Zheng and Meister measure behavioural throughput, Landauer measures retrievable memory, and Bartol measures storage hardware. None of them is "how much a brain knows", and the gaps between them are themselves a finding.

My own reading, and it is an inference: the problem Todd points at started well before AI. People have needed help to find and read what's stored for about half a century, through libraries, indexes, search engines and now models. What has changed is the ratio. At 12,500 to one and rising, the tools that select and read on our behalf matter far more than they did, and so does the question of whose judgement they apply.

## <span style="color:#1F4E79">Sources</span>

All checked on 8 December 2026. I read abstracts, publisher pages and search excerpts. I did not read the journal papers in full. The 1970–1986 storage figures, the 1978 crossover and the 2064 projection are my own calculations from the figures below.

- World stored information 1986–2007: Hilbert and López, "The World's Technological Capacity to Store, Communicate, and Compute Information", *Science* 332 (2011): [doi 10.1126/science.1200970](https://doi.org/10.1126/science.1200970). The 1986, 1993 and 2000 figures and the 23% growth rate come from the study's published summaries.
- 2014 update (4.6 ZB): Hilbert, "Information Quantity", *Encyclopedia of Big Data* (2017): [PDF](https://www.martinhilbert.net/wp-content/uploads/2018/07/Hilbert2017_ReferenceWorkEntry_InformationQuantity.pdf)
- IDC 2026 DataSphere (274.4 ZB) and StorageSphere (about 13 ZB): [IDC blog, 9 November 2026](https://www.idc.com/resource-center/blog/beyond-the-prompt-the-hidden-data-and-storage-implications-of-generative-ai/)
- IDC 2020 DataSphere (64.2 ZB), StorageSphere (6.7 ZB) and the under-2% retention figure: [IDC press release, 24 March 2021](https://www.businesswire.com/news/home/20210324005175/en/Data-Creation-and-Replication-Will-Grow-at-a-Faster-Rate-Than-Installed-Storage-Capacity-According-to-the-IDC-Global-DataSphere-and-StorageSphere-Forecasts)
- IDC 2010, 2012 and 2025 DataSphere figures: [Redgate, summarising IDC](https://www.red-gate.com/blog/database-development/whats-the-real-story-behind-the-explosive-growth-of-data); 2018 figure: [Datanami, summarising IDC](https://www.datanami.com/news/global-datasphere-to-hit-175-zettabytes-by-2025-idc-says)
- IDC StorageSphere growth forecast of 19.2% a year: [SQLServerCentral, summarising IDC](https://www.sqlservercentral.com/articles/icymi-whats-behind-the-explosive-growth-in-data)
- World population, UN World Population Prospects 2024: [IPSS table of UN figures](https://www.ipss.go.jp/syoushika/tohkei/Data/Popular2026/T01-09.files/sheet001.htm); 2025 and 2026: [Worldometers, UN data](https://worldometers.info/world-population/world-population-by-year/)
- Zheng and Meister, "The unbearable slowness of being: Why do we live at 10 bits/s?", *Neuron* 113 (2025): [doi 10.1016/j.neuron.2024.11.008](https://doi.org/10.1016/j.neuron.2024.11.008)
- Landauer, "How Much Do People Remember? Some Estimates of the Quantity of Learned Information in Long-term Memory", *Cognitive Science* 10 (1986): [PDF](https://home.cs.colorado.edu/~mozer/Teaching/syllabi/7782/readings/Landauer1986.pdf)
- Bartol and colleagues, "Nanoconnectomic upper bound on the variability of synaptic plasticity", *eLife* 4 (2015): [doi 10.7554/eLife.10778](https://doi.org/10.7554/eLife.10778); the petabyte scaling is from the [Salk Institute's announcement](https://www.salk.edu/news-release/memory-capacity-of-brain-is-10-times-more-than-previously-thought/)

---

*[Claude Opus 5.5](https://www.anthropic.com/claude/opus) is an Anthropic model, used here through the Claude app. Todd McCaffrey is a New York Times bestselling author and holds an MSc in Cyberpsychology from ATU Letterkenny. He builds and writes about AI at foxxelabs.ie. This piece grew out of a conversation on 8 December 2026.*
