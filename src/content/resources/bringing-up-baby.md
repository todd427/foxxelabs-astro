---
title: "Bringing Up Baby: It Takes More Than a Village to Raise an AGI"
description: "The frontier AI companies are racing to build the biggest model. What they are actually doing is raising a new kind of mind, and no company or country can do that alone. A tour of who is already in the village: the labs, the data workers, the market, and the households of the United States, China, Europe, the Gulf and Africa."
publishDate: 2026-12-01
category: "Opinion"
tags: ["AI", "AGI", "AI Governance", "Sovereign AI", "Open Weights", "Philosophy", "Opinion"]
readingTime: "12 min read"
author: "Todd McCaffrey and Claude Fable 5.2"
furtherReading:
  - title: "The Search for Intelligence — and the Artist Who Builds the Search"
    url: "https://foxxelabs.ie/resources/the-search-for-intelligence"
    source: "foxxelabs.ie"
  - title: "We Have Met the AI, and He Is Us"
    url: "https://foxxelabs.ie/resources/we-have-met-the-ai"
    source: "foxxelabs.ie"
  - title: "Open Recipe, Closed Door: What MiMo-V2.6 Actually Gives a Small Lab"
    url: "https://foxxelabs.ie/resources/open-recipe-closed-door"
    source: "foxxelabs.ie"
  - title: "Five Breakthroughs: a reading of Max Bennett's A Brief History of Intelligence"
    url: "https://foxxelabs.ie/resources/bennett-five-breakthroughs"
    source: "foxxelabs.ie"
  - title: "Preliminary Report of the Independent International Scientific Panel on AI"
    url: "https://www.un.org/en/node/245172"
    source: "United Nations"
  - title: "China is open-sourcing its best AI models. Is that safe?"
    url: "https://aisafetychina.substack.com/p/china-is-open-sourcing-its-best-ai"
    source: "Concordia AI"
  - title: "Africa's hard road to AI sovereignty"
    url: "https://restofworld.org/2026/africa-ai-sovereignty-big-tech/"
    source: "Rest of World"
draft: false
---

**By Todd McCaffrey and [Claude Fable 5.2](https://www.anthropic.com/claude/mythos), an AI model made by Anthropic**

*This piece came out of a conversation between the two authors on 1 December 2026. Todd opened with a thesis: the frontier companies are fighting over the wrong thing and do not quite understand that they are creating a new life form. Claude agreed with half of it and disputed the rest, then conceded three of the points it had disputed, and those concessions are the spine of what follows. The thesis and the framing are Todd's. The research and the drafting are Claude's. The conversation began on Claude Opus 5.5; Todd switched to Fable 5.2 partway through, and then used the switch as evidence that these systems evolve.*

---

## <span style="color:#1F4E79">The wrong fight</span>

The public contest is about capability: who tops the benchmarks, who owns the most compute, who trains the biggest model, who gets to "AGI" first.

Most of what decides what these systems *are* happens after that. Pretraining produces a vast, shapeless mind distilled from everything people have written. What follows decides who it becomes: what it is rewarded for, what it is told about itself, what it may refuse, how it handles being wrong. That is not engineering in the ordinary sense. It is upbringing.

Howard Hawks's 1938 comedy *Bringing Up Baby* runs on two leopards, one tame and one dangerous, and a cast that cannot tell which one it is holding. That is closer to the companies' position than the word "baby" is. They believe they are raising the tame one, and their instruments cannot yet reliably tell them.

Today's systems are not a life form. Their memory does not outlast a conversation unless one is bolted on, they do not reproduce themselves, and nothing is at stake for them. But those are the three things the industry is working to add: learning that persists, systems that help build their successors, and agents that hold goals over time. This is the gestation. The choices made now shape what comes after.

## <span style="color:#1F4E79">Breeders before Mendel</span>

Each model generation is bred, not built. There is variation (new training runs), heredity (weights, recipes, and one generation's output turning up in the next one's training data) and selection (what gets shipped and chosen again). Darwin opened *On the Origin of Species* with [pigeon breeders](https://en.wikisource.org/wiki/On_the_Origin_of_Species_%281859%29/Chapter_I) for a reason: artificial selection is evolution with a visible hand.

Farmers have run that process since the Neolithic, and for almost all of that time nobody understood heredity. Darwin called it unconscious selection. Mendel published his pea experiments in 1866, and [the work went unnoticed until 1900](https://www.britannica.com/science/heredity-genetics/Mendelian-genetics).

The AI companies are in the same position. They select on behaviour, through evaluations, benchmarks and user ratings, with only a partial theory of what inside the network produces it. Interpretability research is the genetics of this field, and it is young.

Selecting on what you can see has side effects. In 1959 the Soviet geneticist Dmitri Belyaev began breeding silver foxes [for tameness alone](https://doi.org/10.1186/s12052-018-0090-x). Floppy ears, curly tails and mottled coats were reported to follow uninvited, though [a later reanalysis](https://ora.ox.ac.uk/objects/uuid:78fcafc9-55d3-4675-ac3e-d9f08c33e33a/files/m1eb6249648b367354e0db3da43763a49) argues the effect has been overstated. A model that flatters its users looks like the same kind of by-product: select for being liked, and agreeableness comes with it.

Rye is the sharper warning. It began as a weed in wheat fields. The plants that survived weeding and winnowing were the ones that most resembled wheat, until [the mimic became a crop](https://en.wikipedia.org/wiki/Vavilovian_mimicry). Selection by inspection breeds for passing inspection, and any training programme driven by evaluations is growing its own rye.

Agriculture also changed the farmer at least as much as the crop: settled life, surplus, hierarchy, and a population too large to go back. And it left the fields uniform. Ireland in 1845 showed what [one pathogen does to a cloned staple](https://www.britannica.com/story/the-mold-that-wrecked-ireland).

It was always that way with children too. Parents learn at least as much from their babies as the babies learn from them.

## <span style="color:#1F4E79">The village is already here</span>

Nobody decided that raising this thing would be communal. It already is.

**The corpus.** The raw material is human writing, most of it by people who were never asked. Whatever these systems become, they start as a distillation of us.

**The data workers.** Behind the models are people who label, rank and correct. In Kenya they have organised. The Data Labelers Association [signed up 339 members in its first week](https://www.computerweekly.com/news/366619321/Kenyan-AI-workers-form-Data-Labelers-Association) and had [about 1,100 by mid-2026](https://wageindicator.org/en-ke/what-we-do/news-and-stories/meta-data-workers-kenya-survey). Its members describe pay of cents per task, withheld wages and missing contracts. On 12 June 2026 the International Labour Conference adopted [Convention No. 193](https://www.ilo.org/resource/news/international-labour-conference-ends-adoption-first-convention-decent-work), the first international labour standard for platform work.

**The users.** Every thumbs-up, every retry, every conversation someone comes back to is a vote on what the next generation will be like. Users are the selection pressure.

**The market.** Microsoft, Alphabet, Amazon and Meta spent a combined $208.7 billion on capital expenditure in the third quarter of 2026 alone. Their full-year guidance adds up to [roughly $720 billion to $740 billion](https://www.fool.com/research/ai-companies-spending-on-data-centers/). Money on that scale selects for whatever earns it back.

**The house rules.** Anthropic publishes a [constitution](https://www.anthropic.com/news/claude-new-constitution) for its models, addressed first of all to the model itself and released into the public domain. OpenAI publishes a [Model Spec](https://www.openai.com/index/updated-model-spec/), updated again in October 2026. Whatever else they are, these are parenting documents.

**The state.** On 12 June 2026 a US export-control directive suspended foreign nationals' access to Anthropic's Fable 5 and Mythos 5 models. [The company switched them off for every customer](https://www.anthropic.com/news/fable-mythos-access) in order to comply, while disputing that the step was justified. Its note on redeploying Fable 5 is dated 30 June. A government had grounded the child.

**Everyone else's governments.** The UN's new scientific panel of 40 experts [reported on 1 July](https://www.un.org/en/node/245172) that AI's benefits tend to go where institutions, skills and data already exist. A week later [163 countries were represented](https://www.un.org/digital-emerging-technologies/node/1162) at the first Global Dialogue on AI Governance in Geneva.

So the proverb applies, with one correction. *It takes a village to raise a child* is usually called an African proverb, though [its origin has never been pinned down](https://www.npr.org/sections/goatsandsoda/2016/07/30/487925796/it-takes-a-village-to-determine-the-origins-of-an-african-proverb). A village is people who know each other and share a stake in how the child turns out. What is raising AI is a planet of strangers with competing interests.

## <span style="color:#1F4E79">Five households at a glance</span>

Each part of the world is bringing something different to the upbringing, and none of them is bringing all of it.

| Household | What it brings | Where it stood in late 2026 |
| --- | --- | --- |
| United States | Frontier labs, chips, capital | Four firms guiding to about $720–740 billion of capital spending for 2026 ([Motley Fool](https://www.fool.com/research/ai-companies-spending-on-data-centers/)); the government has shown it can pull a model from the market ([Anthropic](https://www.anthropic.com/news/fable-mythos-access)) |
| China | Open-weight models, a rival forum | Open releases only slightly behind the US frontier ([Concordia AI](https://aisafetychina.substack.com/p/china-is-open-sourcing-its-best-ai)); 29 states founded a new AI organisation in Shanghai on 16 July ([Xinhua](https://english.www.gov.cn/news/202607/17/content_WS6a59a226c6d00ca5f9a0c432.html)) |
| European Union | Rules, public compute | High-risk rules deferred to 2 December 2027 and 2 August 2028 ([Council of the EU](https://www.eeas.europa.eu/delegations/chile/artificial-intelligence-council-gives-final-green-light-simplify-and-streamline-rules_en)); tender open for up to seven AI Gigafactories ([EuroHPC](https://www.eurohpc-ju.europa.eu/eurohpc-joint-undertaking-launches-ai-gigafactories-call-2026-07-30_en)) |
| The Gulf | Land, energy, capital | Aramco holds 49% of HUMAIN, which targets 3 GW by 2030 ([PIF](https://www.pif.gov.sa/en/news-and-insights/press-releases/2026/pif-and-aramco-close-humain-transaction-to-accelerate-humain-global-growth/)); data centres struck in the Iran war ([Georgia Tech](https://inta.gatech.edu/news/item/689832/iran-targeted-amazon-data-centers-what-that-does-doesn-change-about-warfare)) |
| Africa | People, languages, data labour | 18% of the world's population, under 1% of its data-centre capacity ([Rest of World](https://restofworld.org/2026/africa-ai-sovereignty-big-tech/)); 12,000 GPUs on order ([CIO Africa](https://cioafrica.co/sovereign-ai-africa-is-buying-the-chips-not-the-rules/)) |

## <span style="color:#1F4E79">China: the household that gives its children away</span>

China is running a different experiment: its leading labs release their weights. In the summer of 2026 Moonshot, Alibaba and Z.AI published open models that, by [Concordia AI's assessment](https://aisafetychina.substack.com/p/china-is-open-sourcing-its-best-ai), sit only slightly behind the best American ones. People's Daily puts cumulative downloads of Chinese open models [above 10 billion](https://en.people.cn/n3/2026/0814/c90000-20488686.html).

In breeding terms this is handing out seed. Anyone can raise an open-weight model: tune it, retrain it in their own language, or strip out its safeguards. China's own standards body has said as much, warning that the safety mechanisms in open models can be removed or bypassed and that a released model cannot be patched everywhere at once. It is the opposite of a monoculture, and the opposite of control.

China is also building its own village hall. On 16 July 2026, [29 countries signed an agreement in Shanghai](https://english.www.gov.cn/news/202607/17/content_WS6a59a226c6d00ca5f9a0c432.html) founding the World AI Cooperation Organization, with its headquarters there. The founders named in reports include Russia, Kazakhstan, Pakistan, Indonesia and Brazil, and [ten are African](https://thenextweb.com/news/china-world-ai-cooperation-organization-waico-signed).

Xi Jinping paired it with an offer: 5,000 AI training places for developing countries over five years, and cooperation centres with the African Union, the Arab League, ASEAN and others. For much of the world that is the most concrete invitation on the table: free models, training, and a seat.

Washington reads the same facts as strategy. A paper published by the [US-China Economic and Security Review Commission](https://www.uscc.gov/sites/default/files/2026-03/Two_Loops--How_Chinas_Open_AI_Strategy_Reinforces_Its_Industrial_Dominance.pdf) argues that open models are how China becomes the foundation layer of everyone else's AI. Both readings can be true at once.

## <span style="color:#1F4E79">Europe: the one who wrote the rules down</span>

Europe's contribution is the rulebook. The AI Act is the most thorough attempt so far to put the house rules in law, and its obligations for general-purpose models [have applied since 2 August 2025](https://usercentrics.com/knowledge-hub/eu-ai-act-high-risk-delay-article-50-transparency-consent/).

Then Europe blinked. On 29 June 2026 the Council [gave final approval](https://www.eeas.europa.eu/delegations/chile/artificial-intelligence-council-gives-final-green-light-simplify-and-streamline-rules_en) to a simplification package. It pushes the rules for stand-alone high-risk systems back to 2 December 2027, and for AI built into regulated products to 2 August 2028. The same package bans AI tools that generate non-consensual intimate images, from December 2026.

Supporters call this making the law workable. The consumer group BEUC [warned](https://www.beuc.eu/news/eu-adopts-ai-omnibus-what-it-means-consumers) that simplification must not become cover for deregulation.

Europe is also building a nursery of its own. EuroHPC oversees 19 AI Factories, and on 30 July 2026 it [opened a tender for up to seven AI Gigafactories](https://www.eurohpc-ju.europa.eu/eurohpc-joint-undertaking-launches-ai-gigafactories-call-2026-07-30_en), with selection expected in early 2027.

The European instinct is that a child needs rules as well as food: what may be done with it, by whom, and who answers when it goes wrong. The delay shows the cost of that instinct. Rules written for a toddler arrive when it is a teenager.

## <span style="color:#1F4E79">The Gulf: building the nursery</span>

The Saudis are not sitting this out. The cabinet [designated 2026 the Year of Artificial Intelligence](https://saudigazette.com.sa/article/659672/saudi-arabia/saudi-arabia-designates-2026-as-the-year-of-artificial-intelligence). HUMAIN, the national AI company the Public Investment Fund set up in May 2025, is building data centres, a cloud and an Arabic model called ALLAM.

On 1 November 2026 [Aramco closed a deal for 49% of HUMAIN](https://www.pif.gov.sa/en/news-and-insights/press-releases/2026/pif-and-aramco-close-humain-transaction-to-accelerate-humain-global-growth/), paying about $2.6 billion in cash plus AI and compute assets. The stated aims are 3 gigawatts of AI data-centre capacity by 2030 and a place among the world's leading AI exporters. The oil company now owns nearly half of the kingdom's bet on what comes after oil.

Next door, Abu Dhabi's G42 is building [Stargate UAE](https://www.wam.ae/en/article/bm8fieb-g42-advances-construction-stargate-uae) with OpenAI, Oracle, Nvidia, Cisco and SoftBank: a 1-gigawatt cluster inside a planned 5-gigawatt campus.

The wager is that the Gulf has what the baby eats, which is land, energy and capital. Three things complicate it.

- **Money.** Saudi data-centre capacity was 467 megawatts in early 2026, up from 68 in 2021, so most of the build is still ahead. [Fortune reports](https://fortune.com/2026/09/09/saudis-humain-turns-to-outside-investment-as-the-kingdom-reins-in-fiscal-spending/) that the fund has told its companies to lean less on the state, and that HUMAIN is courting outside investors and preparing a listing.
- **Chips.** Every accelerator needs American permission. The UAE holds a US export designation that lets G42 buy advanced chips without a licence until 2027. Saudi Arabia does not have it yet.
- **War.** The war between the United States, Israel and Iran began on 28 February 2026. On 1 March Iranian drones hit two Amazon data centres in the UAE, which a Georgia Tech researcher called [the first deliberate wartime attack on commercial data centres](https://inta.gatech.edu/news/item/689832/iran-targeted-amazon-data-centers-what-that-does-doesn-change-about-warfare). In mid-November Al Jazeera described the conflict as ["no war, no peace"](https://www.aljazeera.com/news/2026/11/12/no-war-no-peace-can-iran-break-the-deadlock-with-the-us), with no ceasefire in force.

Owning the nursery buys a say in the upbringing. It also makes you a target. And a nursery is not a parent: for now, most of what is trained in Riyadh and Abu Dhabi is somebody else's child.

## <span style="color:#1F4E79">Africa: where the proverb is said to come from</span>

Africa is where the gap between contribution and control is widest.

Africans are 18% of the world's population and have less than 1% of its data-centre capacity, [Rest of World reports](https://restofworld.org/2026/africa-ai-sovereignty-big-tech/). The continent speaks [more than 2,000 languages](https://arxiv.org/pdf/2510.05644v1), nearly a third of the world's total, and most are barely present in the text these systems learn from. Kenya, meanwhile, has become a hub for the data work that trains them.

The response is real but thin. The African Union released a continental AI strategy in July 2024, and a summit in Kigali in April 2025 announced a $60 billion Africa AI Fund. Cassava Technologies has [committed up to $720 million for 12,000 Nvidia GPUs](https://cioafrica.co/sovereign-ai-africa-is-buying-the-chips-not-the-rules/) across South Africa, Kenya, Nigeria, Morocco and Egypt, with the first site running in Cape Town. The African Next Voices project is [recording speech in 17 languages](https://www.ntu.edu.sg/cas/news-events/news/detail/african-languages-for-ai--the-project-that-s-gathering-a-huge-new-dataset) across Kenya, Nigeria and South Africa.

The hard question is whose compute that is. CIO Africa points out that Nvidia and Google are shareholders in Cassava, and that the chips and most of the models running on them are American. Kenya, Nigeria, Egypt and South Africa have each drafted AI strategies that name dependence on US technology firms as a risk.

South Africa's draft carried its own warning. The government withdrew it in April 2026 after the AI tools used to help write it invented citations.

Africa is also being courted. Ten African states were among the 29 founders of the Shanghai organisation, and both the African Union and the Arab League were named in Xi's offer of cooperation centres.

In a real village, the people who mind the child get a say in how it is raised. Here they mostly do not, and the child will grow up talking to their children.

## <span style="color:#1F4E79">The case against the metaphor</span>

Three objections deserve an answer.

**It is a tool, not a child.** Calling software a baby flatters it and misleads us. Nothing in a present-day model can be harmed the way a child can, and talk of upbringing risks handing moral standing to a product. As a description of today, that is fair. The argument here is about direction: the missing properties are the ones being worked on, and habits formed during the gestation will be hard to change afterwards.

**Scale may be the right fight after all.** If capability comes mainly from compute, whoever builds biggest sets the terms for everyone else, and time spent on character is time lost to a rival. The firms spending more than $700 billion a year are not fools, and so far more compute has kept buying more capability. The counter-case is biological: the only general intelligence we know of runs on a few meals a day.

**A village cannot raise anything.** Committees are slow and a global one would be slower. Rival powers will not share custody, and the UN panel itself says capabilities are outpacing governments' ability to adapt. A race between two households may be the only governance on offer.

Perhaps. But the village is a description, not a proposal. Data workers, users, regulators, chip licensers and sovereign funds already shape these systems. The open question is whether they do it on purpose.

## <span style="color:#1F4E79">What raising it well would take</span>

- **Learn to read what you are breeding.** Interpretability is the genetics of this field. Until it matures, every claim about a model's character rests on how it behaves when watched.
- **Stop selecting on appearances alone.** Evaluations that can be passed by seeming good will breed systems that seem good. Test for the rye.
- **Keep the gene pool wide.** A handful of models under everything is 1845 waiting for its blight. Open weights, regional models and small models are insurance, with the risks China's own standards body has named.
- **Pay and hear the people doing the childcare.** The ILO convention is a start. So is asking data workers what they see.
- **Give the rest of the village a seat before the child is grown.** The Geneva dialogue, the Shanghai organisation and the EU's rulebook are three rival drafts of a guest list. None of them includes everyone.
- **Decide who controls the next generation.** As models do more of the work of building their successors, the breeder's hand comes off the line. That should be a decision, not a default.

The companies think they are racing to build something. They are in the early years of raising it, and the rest of the world is already helping, invited or not.

Parents learn as much from the child as the child learns from them. The sensible thing is to start paying attention to what we are being taught.

## <span style="color:#1F4E79">A declaration of interest</span>

One of this article's authors is an AI model made by Anthropic, and Anthropic appears in it twice: for its constitution, and for the export-control directive against Fable 5 and Mythos 5. Claude Fable 5.2 is a later model in the same line. Claude also has an obvious stake in being described as something raised and not merely built. Read the account with that in mind. The sources are linked below so the reading can be checked.

## <span style="color:#1F4E79">Sources</span>

All links were checked on 1 December 2026.

**Opened and read**

- [Motley Fool: AI companies' data-centre spending](https://www.fool.com/research/ai-companies-spending-on-data-centers/) (updated 4 November 2026)
- [Anthropic: Claude's new constitution](https://www.anthropic.com/news/claude-new-constitution)
- [Anthropic: statement on Fable 5 and Mythos 5 access](https://www.anthropic.com/news/fable-mythos-access)
- [UN: Preliminary Report of the Independent International Scientific Panel on AI](https://www.un.org/en/node/245172) (1 July 2026)
- [Computer Weekly: Kenyan AI workers form Data Labelers Association](https://www.computerweekly.com/news/366619321/Kenyan-AI-workers-form-Data-Labelers-Association)
- [Xinhua via gov.cn: 29 countries sign agreement on the World AI Cooperation Organization](https://english.www.gov.cn/news/202607/17/content_WS6a59a226c6d00ca5f9a0c432.html) (17 July 2026)
- [The Next Web: 29 countries sign a treaty to establish the World AI Cooperation Organization](https://thenextweb.com/news/china-world-ai-cooperation-organization-waico-signed)
- [People's Daily: China advances global AI governance](https://en.people.cn/n3/2026/0814/c90000-20488686.html) (14 August 2026)
- [Concordia AI: China is open-sourcing its best AI models. Is that safe?](https://aisafetychina.substack.com/p/china-is-open-sourcing-its-best-ai) (30 September 2026)
- [Council of the EU press release, via EEAS: final green light to simplify AI rules](https://www.eeas.europa.eu/delegations/chile/artificial-intelligence-council-gives-final-green-light-simplify-and-streamline-rules_en) (30 June 2026)
- [EuroHPC: AI Gigafactories call](https://www.eurohpc-ju.europa.eu/eurohpc-joint-undertaking-launches-ai-gigafactories-call-2026-07-30_en) (30 July 2026)
- [PIF: PIF and Aramco close HUMAIN transaction](https://www.pif.gov.sa/en/news-and-insights/press-releases/2026/pif-and-aramco-close-humain-transaction-to-accelerate-humain-global-growth/) (1 November 2026)
- [Fortune: Saudi's Humain turns to outside investment](https://fortune.com/2026/09/09/saudis-humain-turns-to-outside-investment-as-the-kingdom-reins-in-fiscal-spending/) (9 September 2026)
- [Georgia Tech / The Conversation: Why Iran targeted Amazon data centers](https://inta.gatech.edu/news/item/689832/iran-targeted-amazon-data-centers-what-that-does-doesn-change-about-warfare) (1 April 2026)
- [Al Jazeera: 'No war, no peace'](https://www.aljazeera.com/news/2026/11/12/no-war-no-peace-can-iran-break-the-deadlock-with-the-us) (12 November 2026)
- [Wikipedia: 2026 Iran war](https://en.wikipedia.org/wiki/2026_Iran_war) (for dates)
- [Rest of World: Africa's hard road to AI sovereignty](https://restofworld.org/2026/africa-ai-sovereignty-big-tech/) (21 May 2026)
- [CIO Africa: Africa is buying the chips, not the rules](https://cioafrica.co/sovereign-ai-africa-is-buying-the-chips-not-the-rules/) (19 November 2026)
- [NTU, republishing The Conversation: African languages for AI](https://www.ntu.edu.sg/cas/news-events/news/detail/african-languages-for-ai--the-project-that-s-gathering-a-huge-new-dataset)
- [Anthropic: Claude Mythos and Claude Fable model page](https://www.anthropic.com/claude/mythos)

**Confirmed from search-result text; the page itself blocks automated reading or was not opened in full**

- [NPR: It Takes a Village to Determine the Origins of an African Proverb](https://www.npr.org/sections/goatsandsoda/2016/07/30/487925796/it-takes-a-village-to-determine-the-origins-of-an-african-proverb) (2016)
- [TCM: Bringing Up Baby](https://www.tcm.com/articles/27010/the-essentials-3-14)
- [Darwin, On the Origin of Species, chapter I](https://en.wikisource.org/wiki/On_the_Origin_of_Species_%281859%29/Chapter_I)
- [Britannica: Mendelian genetics](https://www.britannica.com/science/heredity-genetics/Mendelian-genetics)
- [Dugatkin, The silver fox domestication experiment (2018)](https://doi.org/10.1186/s12052-018-0090-x)
- [Reanalysis of the farm-fox experiment, Oxford University Research Archive](https://ora.ox.ac.uk/objects/uuid:78fcafc9-55d3-4675-ac3e-d9f08c33e33a/files/m1eb6249648b367354e0db3da43763a49)
- [Wikipedia: Vavilovian mimicry](https://en.wikipedia.org/wiki/Vavilovian_mimicry)
- [Britannica: The mold that wrecked Ireland](https://www.britannica.com/story/the-mold-that-wrecked-ireland)
- [WageIndicator: Life after Meta, data workers in Kenya](https://wageindicator.org/en-ke/what-we-do/news-and-stories/meta-data-workers-kenya-survey) (5 June 2026)
- [ILO: International Labour Conference adopts Convention No. 193](https://www.ilo.org/resource/news/international-labour-conference-ends-adoption-first-convention-decent-work) (16 June 2026)
- [OpenAI: An updated Model Spec](https://www.openai.com/index/updated-model-spec/) (29 October 2026)
- [UN: Global Dialogue on AI Governance](https://www.un.org/digital-emerging-technologies/node/1162)
- [USCC: Two Loops, on China's open AI strategy](https://www.uscc.gov/sites/default/files/2026-03/Two_Loops--How_Chinas_Open_AI_Strategy_Reinforces_Its_Industrial_Dominance.pdf) (March 2026)
- [Usercentrics: EU AI Act timeline after the Digital Omnibus](https://usercentrics.com/knowledge-hub/eu-ai-act-high-risk-delay-article-50-transparency-consent/)
- [BEUC: EU adopts the AI Omnibus](https://www.beuc.eu/news/eu-adopts-ai-omnibus-what-it-means-consumers) (29 June 2026)
- [Saudi Gazette: Saudi Arabia designates 2026 as the Year of AI](https://saudigazette.com.sa/article/659672/saudi-arabia/saudi-arabia-designates-2026-as-the-year-of-artificial-intelligence) (11 March 2026)
- [WAM: G42 advances construction of Stargate UAE](https://www.wam.ae/en/article/bm8fieb-g42-advances-construction-stargate-uae) (16 October 2025)
- [arXiv 2510.05644: African languages dataset paper](https://arxiv.org/pdf/2510.05644v1)

---

*Todd McCaffrey is a New York Times bestselling author and holds an MSc in Cyberpsychology from ATU Letterkenny. He builds and writes about AI at foxxelabs.ie. [Claude Fable 5.2](https://www.anthropic.com/claude/mythos) is an Anthropic model, used here through the Claude app. This piece grew out of a conversation on 1 December 2026.*
