---
title: 'Marketing attribution models explained: what each one rewards, and what it hides'
slug: attribution-models-explained
format: explainer
category: crm-revenue-operations
subcategory: attribution
tags:
  - Attribution
  - Sales and marketing alignment
standfirst: Every attribution model is a rule for sharing credit. Each rule favors some channels and hides others. Understanding the bias built into each model is more useful than searching for the right one.
takeaways:
  - Attribution models describe how credit is assigned; they do not prove what caused a sale.
  - Single-touch models are simple but ignore most of the journey.
  - Multi-touch models spread credit more widely but depend on tracking that misses offline and anonymous activity.
  - Combine models with self-reported attribution and controlled tests for a fuller picture.
---
Attribution tries to answer a reasonable question: which marketing activities contributed to revenue? The difficulty is that B2B purchases involve many people, many interactions and long time frames. No model can see all of it, so every model makes assumptions about how to share credit for what it can see.

## The common models

| Model | How it assigns credit | Tends to favor | What it hides |
| --- | --- | --- | --- |
| First touch | All credit to the first recorded interaction | Awareness channels such as search, social and content | Everything that happened after the first visit |
| Last touch | All credit to the last interaction before conversion | Bottom-of-funnel channels such as demo requests and retargeting | The work that created interest in the first place |
| Linear | Equal credit to every recorded interaction | Channels with many touches | Differences in importance between touches |
| Time decay | More credit to interactions closer to conversion | Late-stage activity | Early influence on long sales cycles |
| Position based | Most credit to the first and last touches, the rest shared | Channels that open and close journeys | The middle of the journey |
| Data driven | Credit assigned by a statistical model trained on journeys | Patterns in the tracked data | Activity the tracking never recorded |

## Single-touch models

First-touch and last-touch models are easy to explain and easy to implement. They are useful for narrow questions, such as which channels bring in new contacts, or what people do just before requesting a demo. They are misleading when used to judge the overall value of a channel, because they give the rest of the journey no credit at all.

## Multi-touch models

Linear, time-decay and position-based models share credit across several interactions. They give a broader view, and they are a reasonable default for comparing programs over time. Their weakness is that the weights are a choice someone made, not a measurement. Change the weights and the ranking of channels can change with them.

Data-driven models replace fixed weights with a statistical estimate. They can find patterns people would miss, but they can only learn from interactions that were tracked. If important influence happens in places tracking cannot see, the model will not credit it.

:::note What tracking misses in B2B
Conversations in private communities, peer recommendations, analyst briefings, podcasts and events often shape B2B decisions without leaving a trackable click. Buying committee members who never fill in a form are also invisible to contact-level models.
:::

## Self-reported attribution

Asking buyers how they heard about you, for example with an open-text field on a demo form, captures influence that tracking cannot. The answers are imperfect, since people forget and simplify, but they often reveal channels that software-based models undervalue.

## Testing for incrementality

The strongest evidence of impact comes from controlled tests. Hold out a comparable group of accounts or regions from a program, then compare outcomes. Tests take planning and patience, but they answer the question attribution models cannot: what would have happened without this activity?

## How to choose

- Match the model to the question. Use first touch to study acquisition, last touch to study conversion, and multi-touch to compare programs over time.
- Keep the model stable. Changing models every quarter makes trends impossible to read.
- Report at the account level as well as the contact level, because B2B buyers decide as groups.
- Agree the model with sales and finance before the numbers are used in budget decisions.

Attribution is a lens, not a verdict. Used alongside self-reported data and controlled tests, it helps teams make better decisions. Used alone, it mostly tells you which assumptions you chose.
