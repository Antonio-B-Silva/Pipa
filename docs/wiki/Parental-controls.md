# Parental controls

An optional page with how the watching goes, not only how much. It is off until you turn on **Configurações > Controle parental** (Settings > Parental controls). It reads the history Pipa already keeps, and turning it off erases nothing.

Everything there counts what played on the YouTube of the linked TVs, with the computer on. It measures and [tells](#alerts), and a goal can also [pause the TV](#goals-that-pause-the-tv). To block a video or a channel, use the [rules](Rules-and-master-switch.md).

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
| **Tentativas bloqueadas** (Blocked) | What Pipa cut, swapped or paused |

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

- **A goal only measures** until you turn on **Pausar a TV** (Pause the TV) in it.
- **The notice comes from Windows, on this computer**: once at 80% of a limit, or 15 minutes before screens off, and once when it is over. For repeats, only when over; for the educational part, when it is reached. Turn it off in **Avisar pelo Windows**. A goal that is already over when you create it does not notify.
- **A goal is about TVs and profiles, not people.** Two children on the same profile add up.
- **Educational** is every video of the channels you mark in **Canais educativos** (Educational channels). With the key below, also the Education and the Science and technology categories.
- **The funnel** starts from all the time watched and keeps, step by step, what was within the hours, within the limit, not repeated and educational. It appears with two goals or more, and shows only the steps you have a goal for. The agreed hours count as one.

## Goals that pause the TV

Each goal has its own switch, **Pausar a TV**, off by default.

| Goal | What it pauses |
| --- | --- |
| **Limite por dia**, **Limite por semana** | Everything, until the day or the week ends |
| **Teto de Shorts** | Each Short, until the day ends. Other videos go on |
| **Desligar antes de dormir** | Everything, from 1 hour before bedtime until 6 in the morning |
| **Pausas** | Everything on that TV for 10 minutes. Trying to play does not make it longer |
| **Conteúdo educativo** | What is not educational, while the educational part is missing |
| **Sem repetição** | Only the video that was repeated |

- **It pauses within about 20 seconds** of the limit. Pressing play again pauses again.
- **Liberar hoje** (Let go today) stops the pauses of that goal until 6 in the morning. **Voltar a pausar** (Pause again) undoes it.
- **It needs Pipa open.** With Pipa closed or the computer off, no goal pauses anything.
- **A TV in Só gravar is never paused**, and the goal says so.
- **The kids profile** is paused through the TV's remote, which needs [its permission](Kids-profile.md).
- **Shorts and categories** are known some seconds after the video starts, so the start of it may play.
- **Conteúdo educativo** needs a marked channel or the key below to have how to tell.

## Alerts

The **Alertas** tab lists what may be worth a talk. Everything is off until you turn it on, and nothing there acts on the TV: open a video in the list to block it or its channel.

- **Palavras sensíveis** (Sensitive words) looks for words in the title of the video and in the name of the channel. Only whole words count, accents and capitals do not matter, and the plural in "s" is found too.
- **Escolher** (Choose) opens the list. Turn a topic on or off, remove a word or add your own.
- **Mudança brusca** (Abrupt change) compares each day with the 28 before it, for each profile of each TV. Weekdays are compared with weekdays and weekends with weekends. It needs 4 such days in the history.

| Change | When it counts |
| --- | --- |
| **Bem mais tela que o costume** (Much more screen time) | At least twice the usual time, and 45 minutes more |
| **Tela em um horário fora do costume** (A strange hour) | 10 minutes or more in an hour never used on those days, nor the hours beside it |
| **Quase tudo em canais novos** (Mostly new channels) | 45 minutes or more, and 60% of the day, in channels not seen in 28 days, when that is not common |

- **The suggested list is Pipa's, not an official one.** We found no national list of words. The topics come close to those of the Brazilian age rating (violence, sex and drugs), plus dangerous dares, self-harm and betting.
- **A word is only a hint.** A harmless video may have one of them, and an improper one may have none.
- **The notice comes from Windows, on this computer**, with the same switch as the goals, **Avisar pelo Windows**. Each video tells once, and words that come within 10 minutes go together. The same kind of change tells again only after 7 days. What Pipa already blocked does not notify, but appears in the list.

## Reports

The **Relatórios** tab takes what Pipa knows out of it, in files you keep. Pick the TV in the sidebar, and the profile and the period at the top. Weeks start on Monday.

| File | What is in it |
| --- | --- |
| **PDF** | Screen time, time per day, hours, the 10 most watched channels, the goals and the alerts. **Lista de vídeos no PDF** (List of videos) adds every video, which makes many pages in long periods |
| **Planilha dos vídeos** (Videos, CSV) | One line for each time a video played: date, time, TV, profile, title, channel, format, minutes, category, what Pipa did and the link |
| **Planilha das metas** (Goals, CSV) | One line for each day or week of each goal: what was agreed, what was measured and whether it was kept |

- **The preview** below the options is what goes in the PDF, with a short list of videos.
- **Past days are measured by the goals of today.** Pipa does not keep the goals you had before.
- **A goal keeps its own reach.** One for every TV still adds them all up in the report of a single TV.
- **A week counts in the period where it ends.** The day or week still going on only counts when its limit was already passed.
- **The spreadsheets** use semicolons and decimal commas, as Excel in Portuguese expects. A title that starts like a formula gets an apostrophe before it, so that it does not run.
- **The history may be shorter than the period**, and the tab says so. See how long it stays in **Configurações > Dados** (Settings > Data).
- **Each file shows what was watched at home.** Pipa sends it nowhere, and erasing the history does not erase the files you saved.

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
