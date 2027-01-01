# Parental controls

An optional page with how the watching goes, not only how much. It is off until you turn on **Configurações > Controle parental** (Settings > Parental controls). It reads the history Pipa already keeps, and turning it off erases nothing.

Everything there counts what played on the YouTube of the linked TVs, with the computer on. It measures and tells; to block, use the [rules](Rules-and-master-switch.md).

## Overview

The **Visão geral** tab. Pick the period at the top: **Agora** (the last hour), today, 7, 30 or 90 days. **Escolher métricas** (Choose metrics) hides what you do not need.

| Metric | How it is measured |
| --- | --- |
| **Shorts e vídeos** | How many times each format played, and how much of the video was watched: 90% or more, 50% to 90%, or less. Click a step to see those videos |
| **Horários** (Hours) | Minutes in each hour of the week. With **Horário combinado** (agreed hours) on, also the time outside them |
| **Sessões** (Sessions) | Viewings on one TV without a break of more than 30 minutes |
| **Por TV** | The time on each device |
| **Canais e temas** (Channels and themes) | The 5 most watched channels, and the words found in the titles of more than one video |
| **Canais novos** (New channels) | Channels never seen before the period. It needs some history from before it |
| **Categorias** (Categories) | Education, games, music and the others, as the creator chose. Needs the key below |
| **Ritmo** (Pace) | Videos left in less than 30 seconds, and videos that started within 20 seconds of the end of the one before |
| **Vídeos repetidos** (Repeated) | Seen 3 times or more on the same day |
| **Tentativas bloqueadas** (Blocked) | What Pipa cut or swapped |

## Goals

What was agreed at home goes in the **Metas** tab. **Nova meta** (New goal) asks what to agree on, how much, for which YouTube profile and for which TV.

| Goal | How it is measured |
| --- | --- |
| **Limite por dia** (Per day) | Time watched today |
| **Limite por semana** (Per week) | Time watched since Monday, to split between the days as you like |
| **Teto de Shorts** (Shorts) | Time in Shorts today |
| **Desligar antes de dormir** (Before bed) | Anything watched from 1 hour before bedtime until 6 in the morning |
| **Pausas** (Breaks) | Time in a row on one TV. A break counts from 10 minutes on |
| **Conteúdo educativo** (Educational) | The part of the week's time in educational videos |
| **Sem repetição** (No repeats) | How many times the same video played today |

- **Goals block nothing.** The TV goes on as it is.
- **The notice comes from Windows, on this computer**: once at 80% of a limit, or 15 minutes before screens off, and once when it is over. For repeats, only when over; for the educational part, when it is reached. Turn it off in **Avisar pelo Windows**. A goal that is already over when you create it does not notify.
- **A goal is about TVs and profiles, not people.** Two children on the same profile add up.
- **Educational** is every video of the channels you mark in **Canais educativos** (Educational channels). With the key below, also the Education and the Science and technology categories.
- **The funnel** starts from all the time watched and keeps, step by step, what was within the hours, within the limit, not repeated and educational. It appears with two goals or more, and shows only the steps you have a goal for. The agreed hours count as one.

## What it cannot know

- **What was searched.** The TV does not tell.
- **Who picked the next video.** One right after the other suggests autoplay, but it is an estimate.
- **The length of older videos.** Viewings recorded before version 0.4.0 show as **Sem duração** (no length), unless you add the key.
- **Which part was watched.** The percentage is the time watched over the length of the video, not the point it reached.

## The YouTube key

Only the categories need it, and the goal of educational videos can use it. It is free, takes a Google account of yours and has nothing to do with the account on the TV.

1. Open [Google Cloud](https://console.cloud.google.com/) and create a project.
2. In **APIs and services > Library**, turn on **YouTube Data API v3**.
3. In **APIs and services > Credentials**, create an **API key**.
4. Restrict the key to YouTube Data API v3, so that it is no use for anything else.
5. Paste it in **Configurações > Controle parental**.

Pipa keeps the key on this computer, encrypted by Windows for your user, and sends it only to Google. It also fills in the length of older videos.
