---
title: What a customer data platform does, and when you do not need one
slug: customer-data-platform-explained
format: explainer
category: analytics-cx
subcategory: customer-data-platforms
softwareCategories:
  - customer-data-platforms
tags:
  - Customer data platforms
  - Data privacy
standfirst: Customer data platforms promise a single view of every customer. Some organizations need one; many do not yet. This explainer covers what the category does, how it differs from tools you may already own and the signs that point either way.
takeaways:
  - A CDP collects customer data from many sources, resolves it into profiles and sends audiences to other tools.
  - It is not a replacement for a CRM or a data warehouse, though it overlaps with both.
  - Packaged and warehouse-native approaches differ mainly in where the data lives and who controls it.
  - Solve data quality and ownership first; a CDP will not fix them on its own.
---
A customer data platform, or CDP, is software that collects data about customers and prospects from many systems, joins it into unified profiles and makes those profiles available to other tools. Marketers use it to build audiences across channels, personalize experiences and analyze behavior without waiting for engineering help each time.

## What a CDP does

Most CDPs perform four jobs.

1. **Collect** events and records from websites, apps, email, advertising, support, billing and the CRM.
2. **Resolve identity** by matching records that belong to the same person or account, using identifiers such as email addresses, login IDs and device information.
3. **Build profiles and audiences** that combine attributes and behavior, for example everyone at target accounts who used a key feature last month.
4. **Activate** those audiences by sending them to email, advertising, personalization and analytics tools.

## What a CDP is not

The category overlaps with several others, which causes confusion.

- **A CRM** is the system of record for sales relationships: accounts, contacts, opportunities and activity. A CDP may feed it but does not replace it.
- **A data warehouse** stores large volumes of data for analysis. Many organizations already have one, and some CDPs now run directly on top of it.
- **A marketing automation platform** runs programs and email. It holds a profile of each contact, but usually only for data that flows into it.

## Packaged and warehouse-native approaches

A packaged CDP collects and stores its own copy of customer data and provides the tools to use it. It can be quicker to get running, especially for teams without strong data engineering support.

A warehouse-native or composable approach keeps the data in your existing warehouse and adds tools for identity, audience building and activation on top. It can avoid duplicating data and give the data team more control, but it depends on a well-run warehouse and people to maintain it.

Neither approach is better in general. The right choice depends on where your data already lives and who will run the system.

## Signs you may need one

- Customer data sits in many systems that cannot easily share it.
- Marketers routinely wait on engineering to build audiences.
- You run personalized experiences across several channels and need them to stay consistent.
- You have the people and budget to implement and maintain the platform, not just license it.

## Signs you may not need one yet

- Most customer data already lives in your CRM and automation platform, and they sync well.
- Your main problems are duplicate records, missing fields or unclear ownership. A CDP will expose these problems, not solve them.
- Nobody would own the platform after implementation.

:::tip Start with the use case
Write down two or three specific audiences or experiences you cannot deliver today, and what they are worth. If a CDP is the only realistic way to deliver them, it is worth evaluating. If they can be built with tools you already have, start there.
:::

## Questions before buying

- Which systems must feed the platform, and which must receive audiences from it?
- How will identity be resolved for both people and accounts?
- Where will the data be stored, and who in our organization will control access?
- How will consent and deletion requests flow through to every connected tool?
- Who will own the platform day to day after launch?
