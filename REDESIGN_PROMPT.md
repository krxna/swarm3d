# Redesign the UAV Fog Swarm 3D explainer so anyone gets it in two minutes

## What exists now

`swarm3d/` holds a published web explainer for my research paper (two-stage UAV fog computing). Files: `index.html`, `core.js` (helpers, app shell), `chapters.js` (21 concept scenes), `live.js` (full swarm simulation). It is published at https://claude.ai/artifact/Mr9cHJzafztrcFx5LuTuMV. Read the artifact first, then republish to that same URL.

The paper is `paper/main.tex`, with verified numbers in `paper/NUMBERS.md`. Every claim, number and equation on the page must come from those two files. Anything illustrative (made-up curves, slowed-down timings) must say so on screen.

## What's wrong

People who open it don't understand it. There are 22 chapters, each with a long panel of text, sliders, a readout and links. Someone skimming gets lost in the details and never sees the paper's main points. It takes real effort to get anything out of it. That is the failure to fix.

## The goal

A recruiter or a friend with no CS background opens the link, spends about two minutes, and can then say in their own words:

1. What problem the paper solves.
2. What Stage 1 does, and the one clever thing about it.
3. What Stage 2 does, and the one clever thing about it.
4. What happens when a drone fails.
5. What the results showed, including the honest negative result.

An engineer who wants more can still reach every concept in depth, but only if they choose to.

## How to get there

### 1. Find the story before touching code

- Read the abstract, introduction, contributions and conclusion of `paper/main.tex`. Write down the 4–6 main claims in one plain sentence each. These are the only things the first layer of the page is allowed to say.
- Load `/creative-writing-skills:information-hierarchy` and decide three layers:
  - **Layer 1, the story:** at most 5 beats, about 90 seconds as an autoplay, readable by skimming. One headline sentence, one 3D moment and one "why it's clever" line per beat. No sliders, no equations, no links.
  - **Layer 2, the concepts:** the existing concept scenes, opened from the beat they belong to ("How does it pick? →"). This is where Kalman, MEREC, KL, SPOTIS, attention, PPO and the rest live.
  - **Layer 3, the details:** equations, paper references and code pointers, folded away inside each concept.
- Use one running metaphor for the whole story, carried through every beat, so a reader never has to switch mental models. Spawn 2–3 `creative-writing-skills:brainstormer` agents, each on a different angle (for example a sports team with a captain, an air-traffic tower, a restaurant kitchen with a head chef), and pick the one that maps most cleanly onto both stages *and* the failure case. Check the mapping is honest: every part of the metaphor must correspond to something real in the paper.

### 2. Pick a distinctive visual direction

Follow the method in `/Users/krxna/main/How to turn your AI into a world class designer.pdf`:

- **Seed string:** generate a long random alphanumeric string with a shell command and derive the colour scheme, typography and layout from it, so the design doesn't fall back to model defaults. Don't show the string.
- **Ambitious brief:** write a one-paragraph creative brief that combines the seed direction with the chosen metaphor (for example "a tabletop diorama of a drone squad seen from above, lit like a museum model"). Commit to it across all layers.
- **Restraint:** each screen shows one idea. Delete anything that doesn't help a skimming reader understand the current beat: extra labels, decorative glows, gradients, containers, duplicate explanations.
- **Remove AI tells** during polish: purple gradients, text-left-graphic-right heroes, card grids, emoji icons, tracked uppercase labels, everything centred, walls of explanatory text.

### 2b. Add real imagery with OpenAI

Code-drawn gradients and primitive shapes look AI-made. Use generated images to give the story beats texture and personality: a key visual per beat, textures or backdrops for the 3D scenes (ground, sky, drone materials), and a poster frame for the video.

- **Images: OpenAI.** The Codex CLI is installed (`/Users/krxna/.local/bin/codex`). Use it to generate images so it bills my ChatGPT subscription, not an API key. Confirm it is signed in with my subscription before generating; if it isn't, stop and ask me to run `! codex login`. If Codex can't generate images, ask me for an OpenAI API key and store it in a gitignored `.env.agents` file, never in code or in the published page.
- **Video: OpenAI first, Higgsfield last.** For looping animated graphics or transitions between beats, try OpenAI first. Use the Higgsfield tools only when OpenAI can't do the specific clip, and get a price quote and my approval before any Higgsfield generation.
- Generated images must depict the metaphor and the real system, not invent results: no fake charts, numbers, logos or text baked into images. Put all text in HTML so it stays editable and accessible.
- Upload images to the artifact with the Artifact tool's asset upload and use the returned URLs exactly; the page can't load images from other hosts. Compress them first (WebP or JPEG, under about 300 KB each) so the page stays fast.
- Check every generated image in the browser at desktop and 400 px widths, in light and dark themes.

### 3. Write the words like a person

Load `/creative-writing-skills:llm-writing`.

- Headlines are full sentences that state the point ("The swarm only re-elects its captain when something really changed"), not topic labels ("KL gate").
- Each beat has at most 25 words of body text.
- Use the everyday word. Introduce a technical term only in Layer 2, and only after the plain explanation.
- Mark every line of copy for my review in a list at the end of your report, since I will rewrite some by hand.

### 4. Build

- Reuse `core.js` helpers and the existing scenes. Restructure the navigation; don't rewrite scenes that already work.
- The 3D story beats should be cinematic: a camera move and one thing happening per beat, timed so the autoplay reads like a short film. The same autoplay must work as a screen recording for a video version.
- Keep it working at 400 px wide, in light and dark themes, and with reduced motion (static key frame per beat).
- Keep the JS files ASCII-only (escape non-ASCII as `\uXXXX`) so encoding can't garble text.

### 5. Verify with outside eyes, in loops

**Comprehension loop.** Spawn `creative-writing-skills:reader-sim` agents in fresh contexts with screenshots of Layer 1 only (one per beat, in order) and no code or paper:

- Persona A: a recruiter skimming for 60 seconds.
- Persona B: a smart friend with no CS background.

Ask each to answer the five goal questions above from what they saw. Any wrong or blank answer is a defect in the page, not the reader. Fix and repeat until both personas answer all five correctly.

**Design loop.** After each round of changes, take screenshots and spawn a critic subagent in a fresh context with only the screenshots. Ask it to name the aesthetic the design is going for, imagine how a top design studio would execute it, list the biggest gaps, penalise patterns that feel overdone or AI-generated, and give a score out of 10. Use the same critic prompt every time and don't tell it the target. The work is done when the critic independently scores it 9/10 or higher. Start with two iterations and check the scores are converging before running more.

**Browser check.** Serve `swarm3d/` locally on a free port (8765 is taken), open it in Chrome, step through every beat and every concept, and confirm there are no console errors and no garbled characters.

### 6. Deliver

Republish to https://claude.ai/artifact/Mr9cHJzafztrcFx5LuTuMV, then report:

- the link
- the chosen metaphor and visual direction in two sentences
- the final reader-sim answers and critic score
- the list of copy lines for me to review
- which images and clips were generated, with which tool, and any Higgsfield credits spent
- anything on the page that is illustrative rather than from the paper
