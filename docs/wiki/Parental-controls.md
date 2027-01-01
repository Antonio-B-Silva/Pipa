# Parental controls

An optional page with how the watching goes, not only how much. It is off until you turn on **Configurações > Controle parental** (Settings > Parental controls). It reads the history Pipa already keeps, and turning it off erases nothing.

Everything there counts what played on the YouTube of the linked TVs, with the computer on. It measures; to block, use the [rules](Rules-and-master-switch.md).

## What it shows

Pick the period at the top: **Agora** (the last hour), today, 7, 30 or 90 days. **Escolher métricas** (Choose metrics) hides what you do not need.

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

## What it cannot know

- **What was searched.** The TV does not tell.
- **Who picked the next video.** One right after the other suggests autoplay, but it is an estimate.
- **The length of older videos.** Viewings recorded before version 0.4.0 show as **Sem duração** (no length), unless you add the key.
- **Which part was watched.** The percentage is the time watched over the length of the video, not the point it reached.

## The YouTube key

Only the categories need it. It is free, takes a Google account of yours and has nothing to do with the account on the TV.

1. Open [Google Cloud](https://console.cloud.google.com/) and create a project.
2. In **APIs and services > Library**, turn on **YouTube Data API v3**.
3. In **APIs and services > Credentials**, create an **API key**.
4. Restrict the key to YouTube Data API v3, so that it is no use for anything else.
5. Paste it in **Configurações > Controle parental**.

Pipa keeps the key on this computer, encrypted by Windows for your user, and sends it only to Google. It also fills in the length of older videos.
