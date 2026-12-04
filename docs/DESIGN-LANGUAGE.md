# Saathi Design Language

> Why Saathi looks and behaves the way it does — every decision traced back to a person in an emergency.

---

## 1. The idea: an emergency app that feels like an everyday app

People don't read manuals at the worst moment of their life. Under stress, attention narrows (Easterbrook, 1959) and people fall back on **patterns their hands already know**. So Saathi is built from the most familiar mobile patterns in India — a **map**, a **bottom sheet**, a **bottom tab bar**, a **"who is coming to you" card** — and spends all of its novelty on what only an emergency needs: one-tap SOS, live rescue tracking, calm voice, verification and fallbacks.

> **Rule:** familiar structure, purposeful novelty. If a user has ever tracked a delivery or a cab, they can already use Saathi.

---

## 2. Five principles

| #   | Principle                              | What it means on screen                                                                                                         |
| --- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Send first, ask later**              | SOS fires before any question. Emergency type, triage and details come after help is moving.                                    |
| 2   | **One decision per screen**            | Under stress, more choices = slower choices (Hick's law). Emergency screens have one primary action and one escape.             |
| 3   | **Show, don't promise**                | Every status ("Family alerted ✓", "Ambulance 3 min") comes from a real state change. Nothing says "help is coming" until it is. |
| 4   | **Degrade, never fail**                | No data → SMS. No GPS → landmark. No map → helplines. No voice → buttons. Call 112 is always one tap away.                      |
| 5   | **Calm by default, loud only for SOS** | The resting app is quiet and light; the emergency mode is dark and focused; red appears only when help is being sent.           |

---

## 3. Layout — why map-first with a bottom sheet

**The map is the answer to the first fear: "Will they find me?"** Opening on your own street, with the nearest ER and police already marked, proves location works _before_ you need it — and shows help is physically close.

**Everything you tap lives in a bottom sheet** because:

- **Thumb zone.** On a 6-inch phone, the bottom third is the only area reachable one-handed. Shaking hands and one free hand (the other holding a railing, a child, a wound) are the norm in emergencies.
- **Context stays visible.** The map never disappears; the sheet slides over it. You always see _where_.
- **One familiar shape for every state** — idle, alerting, help assigned, arriving, arrived — the sheet's content changes, the layout doesn't. Nothing to re-learn mid-crisis.

---

## 4. Navigation — why a bottom tab bar

We tested a side drawer and chose a **bottom tab bar** instead:

|                            | Side drawer                                                       | **Bottom tab bar (chosen)** |
| -------------------------- | ----------------------------------------------------------------- | --------------------------- |
| Discoverability            | Hidden behind ☰; usage of hidden navigation drops sharply (NN/g) | Always visible, labelled    |
| Reach                      | Top-left corner — hardest spot to reach one-handed                | In the thumb zone           |
| Elderly / first-time users | "Where did that screen go?"                                       | Recognition, not recall     |
| Emergency                  | Two taps + a scan                                                 | One tap                     |

**Five tabs, each one job:** **Home** (SOS) · **Nearby** (hospitals, police, helplines) · **Safety** (check-in, practice, settings) · **Circle** (people alerted first) · **Medical** (Medical ID). Each has an icon _and_ a label; the active tab fills in with a spring and gets a charcoal pill.

During an SOS the tab bar disappears — emergency screens have no navigation to get lost in.

---

## 5. Colour — four colours, one job each

An emergency screen with many colours makes people _read_ the colours. Saathi uses a deliberately small palette so every colour carries one unmistakable meaning.

| Colour            | Hex                                     | The only thing it means  | Where you see it                                                                       |
| ----------------- | --------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------- |
| **Charcoal**      | `#2C2F3A`                               | Structure                | Headers, primary buttons, cards in emergency mode, map pins for places                 |
| **Signal yellow** | `#FCC32C`                               | _Act_ / _help is coming_ | Text on charcoal buttons, active tab, responders on the map, number plates, "I'm safe" |
| **SOS red**       | `#DE3126`                               | _Emergency_              | SOS slab, countdown, Call 112, your pin during an SOS — nowhere else                   |
| **Safe green**    | `#0B7F56`                               | _Confirmed safe_         | "Help secured in 0:07", "You're safe", arrived ticks                                   |
| Greys             | `#454545` `#5F636E` `#E5E7EB` `#F4F4F6` | Text & surfaces          | Body text, captions, dividers, chips                                                   |
| _Map blue_        | `#0066FF`                               | _You are here_           | Only the location dot — the convention every maps app uses                             |

**Why yellow-on-charcoal:** it is the high-visibility pairing of Indian road signs, hazard markings and commercial number plates — the most legible combination outdoors in harsh sunlight (8.2 : 1) and instantly read as "important, not alarming". Red stays rare, so when it appears it means one thing.

**Rules**

- Responders are told apart by **icon**, never by colour (ambulance, police car, volunteer, family all share yellow).
- Places on the map are charcoal pins with yellow icons; the selected place turns yellow.
- Toggles, progress and chips are charcoal or grey — never extra hues.
- Status is never colour alone: every colour comes with an icon and words.
- Night mode (emergency) uses the same four colours on charcoal surfaces.

---

## 6. Typography

- **Plus Jakarta Sans** — open apertures and a large x-height keep it readable at a glance and at large sizes; geometric enough to feel modern, warm enough to feel human.
- **Noto Sans Kannada / Devanagari / Tamil / Bengali** take over per script at the same weight, so a Kannada screen looks as finished as an English one.
- Scale tuned for a 67-year-old under stress: display 34, h1 24, h2 19, buttons 17 bold, body 15.5, never below 12.
- Every label is designed to wrap or truncate gracefully in all six languages (Kannada and Tamil strings run up to 60% longer than English).

---

## 7. Components

| Component           | Spec                                                                | Why                                                                                                                  |
| ------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Primary button**  | 56 px, 14 px radius, Ink with yellow text                           | Reads as "the main action" from across a room                                                                        |
| **SOS slab**        | 96 px tall, red gradient, breathing ring, morphs into the countdown | Biggest target on the screen, in the thumb zone                                                                      |
| **Bottom sheet**    | White, 24 px top radius, drag handle                                | One container for every state                                                                                        |
| **Responder card**  | Icon, name, origin, gold plate, ETA, call                           | Answers "who is coming, in what, how soon, can I call them?" — what a person in distress needs to trust help is real |
| **Help code**       | 4-digit pill                                                        | Genuine responders say it to you — protection against fake helpers in a crowd                                        |
| **Emergency tiles** | 2×2: Call 112 · Siren · Record · Share                              | The four things people actually need to _do_ while waiting                                                           |
| **Check-in pop-up** | "Everything okay?" — _I feel safe_ / _I need help_, auto-escalates  | Used for crash detection and Walk-me-home                                                                            |
| **Chips**           | Pastel pills with a white icon disc                                 | Secondary actions that never compete with SOS                                                                        |

Spacing grid: 8 · 12 · 16 · 20 · 24. Screen gutter 16.

---

## 8. Motion

Motion explains what just happened; it never delays an emergency action.

| Moment           | Motion                                                                     |
| ---------------- | -------------------------------------------------------------------------- |
| SOS tap          | The slab expands into the full-screen countdown (shared-element morph)     |
| Each second      | Digit rolls, shockwave, soft tick + haptic                                 |
| Countdown → live | Red curtain collapses into a sonar pulse that reveals the map              |
| Live map         | Camera tilts into a 3D night view; routes glow; ETAs roll like an odometer |
| Events           | Dynamic Island expands ("Ambulance accepted · 4 min")                      |
| Tabs             | Cross-fade with a slight scale; active icon springs from outline to filled |
| Pushed screens   | Slide in from the right with parallax, like native navigation              |
| Taps             | Spring press + ink ripple from the touch point                             |

Easing: `cubic-bezier(0.1, 0.4, 0.4, 0.9)` for fades and sheets; springs for anything the finger touches. Everything collapses to instant under _Reduce motion_.

---

## 9. Tone

Short, warm, second person. _"Tap once for help."_ · _"Everything okay?"_ · _"Help is 4 min away."_ · _"You're safe, Lakshmi."_ Kannada first in Bengaluru, one tap to switch between six languages.
