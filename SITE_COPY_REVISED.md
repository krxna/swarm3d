# fogswarm: full site copy

Every piece of user-facing text on the site, in page order. Source: `index.html`, `story.js`, `chapters.js`, `live.js`, `core.js`, `nav.js`, `game/index.html`, `game/tent/game.js`.
`{…}` marks a live value filled in at runtime.

**Browser tab title:** Fog Swarm · How drones share computing tasks

---

## 1. Navbar (fixed, every section)

- Wordmark: **fogswarm.**
- Links: Story · Stage 1 · Stage 2 · Concepts
- Terminal button: `fog-head@swarm ~ $` + status (typed out):
  - online · fire detected · sensors checking in · head steady · you’re the head · ranking 80 drones · assigning tasks · backup taking over · checking results · fire’s out · idle · raw view · `{beat} / {concept}`
  - aria-label: Open the machine-readable view
- Counter: `{seen}/{total}` (tooltip: Concepts explored)
- Menu button (aria-label: Menu)

### Menu (full-screen)

- Chip: fogswarm.
- Close button: CLOSE · ESC
- Links: Why use drones? · Stage 1 · Fog Head · Stage 2 · Tasks · When a drone goes down · How it did · All concepts
- Sheet footer: **Fog Swarm · UAV selection & task distribution** / Stage 1 · MCDM · Stage 2 · PPO / Every 100 ms · tested with 80 drones
- Hint: **DRAG** TO TURN IT · **HOVER** TO LIGHT IT

---

## 2. Hero

- LED ticker (loops): SENSORS NEED ANSWERS IN 150–550 MS /// ONE DRONE COORDINATES THE SWARM /// EVERY TASK GETS A PRIMARY AND A BACKUP ///
- Neon title: **fogswarm.**
- Scroll button: SCROLL
- Section label (screen readers): A drone swarm over a forest fire

---

## 3. Game: “Fog Head” (embedded)

Section label: Play the Fog Head: choose a primary and a backup drone for each task

### Tent overlay

- Kicker: A unified UAV selection & task distribution framework
- Headline: **What if the drones overhead could take over when the ground network goes down?**
- Body: The sensors on the ground need answers within 150 to 550 ms. One drone coordinates the others. We call it the Fog Head. Stage 1 chooses the head, and Stage 2 assigns a primary and a backup to each task. For now, you get to make those decisions.
- Tip: CLICK THE CONSOLE TO PLAY → (when zoomed) CLICK THE SCREEN TO LAUNCH
- Button: SCROLL TO SEE HOW IT WORKS ↓
- Loading: LOADING THE TENT
- Back button: ← BACK

### Console screen (in the tent)

- FOG HEAD
- GROUND NETWORK: DOWN (FIRE) / 12 SENSORS ONLINE / 6 DRONES CHARGED AND READY
- ▶ CLICK TO LAUNCH
- YOU WILL STEP OUTSIDE THE TENT

### Intro card

**TAKE THE FOG HEAD’S SEAT**

A forest fire has knocked out the ground network. The sensors are still sending data, and they need answers fast. Instead of sending everything to a distant cloud server, we can use the computers on the **drones overhead**. That’s the idea behind fog computing: bring the computing closer to the devices that need it.

You’re the Fog Head, the drone coordinating the swarm. For each job, choose a **MAIN** drone to do the computing and a **BACKUP** in case something happens to the first one.

You have 5 jobs to get through. Take your time. The clock stays paused until you’ve made your picks.

Button: START ▶

### HUD

- Top bar: FOG HEAD · JOB {n}/5 · ON TIME {n} · DEADLINE {…} ms · CLOCK PAUSED / PLAYBACK 10× SLOWER
- Drone list headers: DRONE · REPLY ms · BATTERY (low rows: “· TOO LOW”)
- Button: NEXT JOB ▶ / SKIP ▶▶
- Prompt: Choose a MAIN drone with a fast reply and enough battery → Now choose a BACKUP in case the first drone fails
- Help line: Reply time = radio time (how far the drone is) + compute time (how much work it has). Each job uses 25% battery. A drone with less than that will run out mid-job. Click a drone in the sky or in the list, or press 1–6.
- Trap note (some jobs): D{n} JUST GOT BACK FROM PATROL. ITS BATTERY IS LOW.
- Clock: DEADLINE {…} ms · {…} ms
- In-sky labels: D{n} · MAIN/BACKUP ({…} ms · {…}%) · D{n} ✕ LINK LOST / BATTERY DEAD · SENSOR S{n} (needs an answer in {…} ms) · FOG HEAD (your seat)

### Playback log (while a job runs)

- > FOG HEAD ASSIGNS THE JOB: D{m} MAIN, D{b} BACKUP
- > S{n} SENDS ITS DATA TO D{n}
- > D{n} COMPUTES THE ANSWER
- > D{n} SENDS THE ANSWER BACK
- > D{n} RAN OUT OF BATTERY / LOST ITS RADIO LINK. SWITCHING TO BACKUP D{n}
- > BACKUP D{n} DOESN’T HAVE ENOUGH BATTERY EITHER
- > TAP FOR THE NEXT JOB

### Job result

- Headline: ✓ ANSWERED IN {…} ms · ✕ TOO LATE: {…} ms (DEADLINE {…}) · ✕ NO ANSWER: BOTH DRONES FAILED
- What happened:
  - D{m} SENT THE ANSWER BACK ON ITS OWN. BACKUP D{b} WASN’T NEEDED.
  - D{m} RAN OUT OF BATTERY / LOST ITS RADIO LINK AFTER {…} ms. THE SWITCH TOOK {…} ms, AND BACKUP D{b} NEEDED ANOTHER {…} ms. / BACKUP D{b} DIDN’T HAVE ENOUGH BATTERY EITHER.
  - (link loss) THAT LINK FAILURE WAS UNPREDICTABLE. THAT’S WHY WE CHOOSE A BACKUP IN ADVANCE, AND WHY IT NEEDS TO BE FAST TOO.
  - WITH D{n} AS BACKUP IT WOULD HAVE TAKEN {…} ms: TOO LATE.
  - WITH D{n} AS BACKUP ({…}% BATTERY) THERE WOULD HAVE BEEN NO ANSWER AT ALL.
  - WITH D{n} AS BACKUP IT WOULD HAVE ARRIVED IN {…} ms: ON TIME.
  - NO BACKUP COULD HAVE MADE THE DEADLINE. EVEN D{n} WOULD HAVE NEEDED {…} ms.
  - DRONES THAT DIDN’T WORK ON THIS JOB RECOVERED 10% BATTERY (A GAME SIMPLIFICATION).
- Rule line: THE FOG HEAD’S RULE CHOOSES MAIN D{n}, BACKUP D{n} (THE FASTEST DRONE WITH ENOUGH BATTERY, THEN THE NEXT FASTEST). SAME PICKS AS YOU. / SAME DRONES, OPPOSITE ROLES. / YOUR PICKS WORKED TOO. / DIFFERENT PICKS THIS TIME.

### End card

**{n} OF 5 ANSWERED ON TIME**

You made the same picks as the Fog Head’s rule **{n} out of 5** times.

Having a backup gives the job another chance. But switching drones takes time, so choosing just any backup isn’t enough. It needs to be fast enough to meet the deadline.

In the actual swarm, the Fog Head makes these decisions automatically for every task, in milliseconds.

Buttons: PLAY AGAIN ▶ · START THE STORY ▶

### Console-screen versions (canvas, `game/tent/game.js`)

- Title: FOG HEAD / SENSORS ON THE GROUND NEED ANSWERS FAST. THE DRONES OVERHEAD CAN DO THE COMPUTING INSTEAD OF A DISTANT CLOUD. THAT’S FOG COMPUTING. THE FOG HEAD COORDINATES THE SWARM. YOU’RE IN CHARGE: CHOOSE A MAIN DRONE FOR EACH JOB AND A BACKUP IN CASE IT FAILS. 5 JOBS. TAKE YOUR TIME. THE CLOCK WAITS UNTIL YOU CHOOSE. ▶ TAP TO START
- HUD: FOG HEAD · JOB {n}/5 ON TIME {n} · DEADLINE {…} ms · CLOCK PAUSED / 10× SLOWER · TAP TO SKIP · FOG HEAD (YOUR SEAT) · SENSOR S{n} · NEEDS AN ANSWER IN {…} ms · DRONE / REPLY ms / BATTERY · TAP ▶ NEXT JOB
- Help: REPLY TIME = RADIO TIME (DISTANCE) + COMPUTE TIME (HOW MUCH WORK THE DRONE HAS). / EACH JOB USES 25% BATTERY. BELOW THAT, THE DRONE RUNS OUT MID-JOB. TAP A DRONE OR PRESS 1–6.
- Prompts: CHOOSE A MAIN DRONE WITH A FAST REPLY AND ENOUGH BATTERY · CHOOSE A MAIN DRONE · NOW CHOOSE A BACKUP IN CASE THE FIRST DRONE FAILS
- End: {n} OF 5 ANSWERED ON TIME / YOU MADE THE SAME PICKS AS THE FOG HEAD’S RULE {n} OUT OF 5 TIMES. / A BACKUP GIVES THE JOB ANOTHER CHANCE, BUT SWITCHING TAKES TIME. THE BACKUP NEEDS TO BE FAST TOO. / IN THE ACTUAL SWARM, THE FOG HEAD MAKES THESE DECISIONS AUTOMATICALLY FOR EVERY JOB, IN MILLISECONDS. / ▶ TAP TO PLAY AGAIN

---

## Story view chrome (shared by all beats)

- Stage header: Simulation (story) / Live model (concepts) · Drag to turn · Scroll to zoom · Reset view
- Controls: ← · Pause / Play · {deeper button} · → (aria: “Next: {name}”)
- Bottom rail label: THE PATH · cards 01–05 with beat names
- Scroll cue: Scroll for more ↓
- Canvas label: A 3D model of the drone swarm

## 4. The story (5 beats)

### 01 · Why use drones?

**Headline:** What if the drones overhead could take over when the ground network goes down?

**Body:** Imagine a health sensor that needs an answer within 150 to 550 ms. By the time its data travels to a distant data centre and back, it could already be too late. Watch what happens when we do the computing on a drone nearby instead.

**Callout:** Now we have two problems to solve. First, which drone should coordinate the swarm? That’s our Fog Head, the one carrying the flag. We don’t want it changing every time a reading fluctuates because each handover costs time. Second, which drones should actually do the work? Earlier methods addressed one of these problems at a time. This framework brings the two together.

**Button:** Why nearby is faster →

**In-scene labels:**

- Faraway data centre
- Head changes again

### 02 · Stage 1 · Fog Head

**Method tag:** Hybrid MCDM · every 100 ms

**Headline:** Stage 1: how do we choose which drone coordinates the swarm?

**Body:** Every 100 ms, each drone sends six readings. The challenge is making a good decision from numbers that are constantly changing. Here’s how we do it in six steps. You can follow the numbers in the panel on the right.

**Steps:**

1. **Report** [6 readings]: Each drone reports its remaining battery, free memory, reliability, controller delay, workload and remaining flight time.
2. **Filter** [Kalman]: Smooth the readings so a sudden spike doesn’t throw off the decision.
3. **Weight** [MEREC]: Use the readings themselves to work out which criteria matter most right now.
4. **Gate** [KL > 0.05]: Re-rank when the weights have changed enough to matter.
5. **Rank** [SPOTIS]: Compare each drone with an ideal drone. The one with the lowest score is closest to that ideal.
6. **Hand over** [Gain > cost]: Change the Fog Head only when the benefit outweighs the time spent setting up and syncing the new one.

**Button:** Walk through each step →

**In-scene labels, panel text and readouts** ({…} = live value):

- {…} · Fog Head
- Panel header: The election, step {…} of 6 · raw / smoothed / smoothed + weighted
- Panel columns: Battery · Memory · Reliab. · Delay · Load · Flight (each marked "high = good" or "low = good") · score
- Row labels: U5 (badge "Head"), U2, U8, U10, U12 · weight row
- Panel footnote: Readings are illustrative; the steps and thresholds are the paper’s.
- Score tags over drones: {name}  {score}
- Each drone reports six readings. Notice how much they can change between reports.
- Kalman filter: the bar is our smoothed estimate, and the tick is the latest reading. Notice how little a single spike changes the estimate.
- MEREC: leave out one criterion at a time and see how much the overall scores change. Right now, {…} carries the most weight ({…}%).
- above 0.05, so we open the gate and rank the drones again.
- below 0.05, so we keep the existing ranking.
- KL gate: the weights have changed by {…} since the last ranking. That’s {…}
- SPOTIS: each score tells us how far the drone is from the ideal, taking the weights into account. The lowest score belongs to {…} ({…}).
- {…} is already our Fog Head. There’s no need to switch.
- {…} now has a better score than the current head, {…} ({…} vs {…}). Gain: {…} would answer the swarm about 1.8 ms faster. Cost: setting up the new head and syncing with the 11 other drones takes about 3.2 ms. Since 1.8 < 3.2, we’re better off keeping {…} as Fog Head.
- smoothed + weighted
- high = good
- low = good
- Gain < cost: head stays

### 03 · Stage 2 · Tasks

**Method tag:** Attention actor–critic · PPO

**Headline:** Stage 2: every task gets a primary drone and a backup.

**Body:** When a sensor needs something computed, it sends a request to the Fog Head. The head looks at how suitable each drone is for that particular task, rules out unsuitable candidates, and lets a trained policy choose the pair. The actual task data goes straight to the primary drone.

**Steps:**

1. **Describe** [16 features]: Build a 16-feature description of each drone for this task, including its battery, queue, delays and remaining time before the deadline.
2. **Filter** [Battery ≥ 30%]: For the primary, rule out drones below 30% battery or predicted to finish less than 25 ms before the deadline. Keep the three best eligible candidates.
3. **Compare** [Self-attention]: Compare the three candidates in the context of one another.
4. **Pick** [Actor]: Choose a primary drone, then choose a different drone with at least 15% battery as its backup.
✓. **Trained beforehand** [PPO]: The policy learns offline in simulation. During a mission it simply uses what it learned to make decisions.

**Button:** Walk through each step →

**In-scene labels, panel text and readouts** ({…} = live value):

- too slow (> {…} ms)
- ✗ not in top 3
- U5, the Fog Head we kept in Stage 1, receives a task request with a deadline of {…} ms. It calculates 16 features for each drone specifically for this task. We’re showing just two of them here.
- Admission: for the primary, we rule out any drone below 30% battery or predicted to finish later than {…} ms. That leaves a 25 ms safety margin. The best three remaining candidates move on.
- Self-attention lets the candidates be compared in context. The actor uses those representations to assign a probability to each candidate.
- The actor picks {…} as the primary. It then chooses a different drone with at least 15% battery as the backup: {…}.
- The sensor sends its task data directly to {…}. All the Fog Head had to do was decide where it should go. If {…} fails, {…} takes over.
- Policy odds
- not in top 3
- Task request → Fog Head
- Data goes straight to the main drone
- Panel header: Inside the Fog Head · one task · deadline {…} ms
- Panel columns: Battery · Finishes at · Policy odds
- Row badges: Main · Backup; rejection reasons: ✗ battery < 30% · ✗ too slow (> 125 ms) · ✗ not in top 3
- Tags: {name}: main · {name}: backup · {name}: battery < 30% / too slow / not in top 3
- Panel footnote: Drone numbers and odds are illustrative; the rules are the paper’s.

### 04 · When a drone goes down

**Headline:** What happens if one of the drones fails?

**Body:** If the Fog Head fails or its battery drops too low, the next drone in the SPOTIS ranking takes over. If the drone processing a task fails, the backup assigned to that task takes over instead.

**Callout:** In both cases, we already know which drone to turn to. There’s no need to start the selection process from scratch in the middle of a failure; the replacement is a lookup away.

**Button:** What the backup does while it waits →

**In-scene labels, panel text and readouts** ({…} = live value):

- Fog Head down
- Next in ranking takes over
- Primary down
- Backup takes over
- Panel legend: Fog Head · Primary · Backup · Out or failed

### 05 · How it did

**Headline:** More tasks finished on time, with less delay and energy.

**Body:** Tasks have deadlines ranging from 150 ms for the urgent ones to 550 ms. By the time the first 150 ms had passed, our framework had already completed 45% of all tasks. None of the other methods we tested completed as many in that time (paper, Fig. 4a).

**Callout:** Average delay came down to 143.1 ms, an improvement of 8–40%. Average energy use was 156.5 J per task, 11–52% lower. We compared the framework with two existing learning-based schedulers, ReLIEF and FODAS, as well as a baseline with no coordinating Fog Head.

**Button:** Run the whole swarm yourself →

**In-scene labels, panel text and readouts** ({…} = live value):

- Panel legend: Fog Head · Primary · Backup · Out or failed
- Bar chart (Share of all tasks finished by 150 ms): This framework 45% · ReLIEF 39% · FODAS 22% · No Fog Head 19%
- Caption: Share of all tasks finished within 150 ms.

## 5. Concepts (deep-dive pages)

### How the swarm works

#### Why do the computing nearby? (Fog computing)
*Nav label: Computing nearby*

A sensor or camera can collect data, but it might not have enough computing power to process it on its own. Normally, it could send the data to a cloud server. Here, it has another option: send it to one of the drones flying nearby.

> If there’s a computer right above you that can do the job, why send the data all the way to a distant server?

*How it works, with equations and sources*

**Why it matters:** The data has a shorter trip to make, which can help the answer come back sooner. And because these computers can fly, they can move closer to the areas where demand is highest.

**Technical:** Fog computing brings an intermediate layer of computing between IoT devices and the cloud. In this setup, 20 UAVs act as mobile fog nodes across four IoT hotspots, shortening the upload path and reducing round-trip delay.

**What to look for in 3D**

- Watch the device in the middle send the same job along two paths.
- The orange-red packet takes the short trip to a drone and back.
- The brown packet goes up to the cloud and takes much longer to get back.

**Where to read more**

- [What fog computing means (Wikipedia)](https://en.wikipedia.org/wiki/Fog_computing) · Start here
- [How fog computing fits into IoT (Bonomi et al., 2012)](https://doi.org/10.1145/2342509.2342513) · Research paper

**Controls, in-scene labels and readouts** ({…} = live value):

- Faraway cloud data centre
- Nearby fog drone
- Round-trip time / Nearby drone {…} · Cloud {…} / Both trips are slowed down for the animation. Compare the time each one takes.

#### How do drones get sorted into tiers?
*Nav label: Tier 1 and Tier 2*

Not all the drones carry the same hardware. We rank them by their computing capability and divide the swarm into two groups. The more powerful half forms Tier 1, and the other half forms Tier 2.

> Two drones can look identical in the air and still take very different amounts of time to run the same computation.

*How it works, with equations and sources*

**Why it matters:** The tier tells us something about how quickly a drone can process a task. It’s a useful piece of information when we’re deciding where to send work.

**Technical:** Each UAV has its own processor clock speed (1.5–3.0 GHz), throughput (12–24k MIPS), RAM (2–8 GB) and storage (4–8 GB). After ranking the drones, we divide them into two tiers. Stage 2 uses the resulting hardware-tier feature H_j when making task assignments.

```
H_j = η_j / 2      (η_j = hardware tier, 2 tiers by rank)
```

**What to look for in 3D**

- Each drone gets a column. The taller it is, the faster the drone computes.
- Watch the row shuffle and then line up from tallest to shortest.
- The first 10 go dark for Tier 1. The rest turn blue for Tier 2.

**Where to read more**

- [How to count instructions per second (Wikipedia)](https://en.wikipedia.org/wiki/Instructions_per_second) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- Reshuffle drones
- Top 10 · Tier 1
- Rest · Tier 2
- Ranked by computing speed. Top 10 are Tier 1, bottom 10 are Tier 2.
- The drones are shuffled…

#### Why jobs upload faster over a stronger signal
*Nav label: Signal & upload time*

Before a drone can compute anything, the device has to send it the data. In our radio model, the farther the drone is from the device, the weaker the received signal becomes. That reduces the data rate and makes the upload take longer.

> Imagine trying to hold a conversation with someone who keeps walking farther away. Communicating gets harder as the distance grows.

*How it works, with equations and sources*

**Why it matters:** The time spent uploading is time we no longer have for computing. So even a powerful drone may be a poor choice if it’s too far away.

**Technical:** We model the air-to-ground link as line of sight, with a path-loss exponent of 2.3 and a carrier frequency of 2 GHz. Shannon capacity gives us the data rate for a 30 MHz band with thermal noise kTB at 290 K. Once we know that rate, upload time is simply the payload size in bits divided by the rate.

```
g = υ₁ · d^(−2.3)     TR = B · log₂(1 + g·P_tx / N₀)     T_up = size / TR
```

**What to look for in 3D**

- Try the slider to move the drone farther from the device.
- The rings spread out and fade as the signal gets weaker.
- The tall column shows the data rate. When it goes up, the little cubes carrying data move faster.

**Where to read more**

- [How Shannon–Hartley gives the channel rate (Wikipedia)](https://en.wikipedia.org/wiki/Shannon%E2%80%93Hartley_theorem) · Start here
- [How signals fade in free space (Wikipedia)](https://en.wikipedia.org/wiki/Free-space_path_loss) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- Distance along the ground
- Straight-line distance {…} m· signal-to-noise ratio {…} dB · data rate {…} Mbit/s / Time to upload a 500 KB job {…} ms

#### What does flight cost, and how long can you stay up?
*Nav label: Power in the air*

A drone spends energy just staying in the air. Interestingly, under the flight model we use, flying slowly can actually use less power than hovering. Fly much faster, though, and the power needed starts climbing again.

> Staying in one spot isn’t necessarily the cheapest way for a rotorcraft to stay airborne. The power curve below shows why that matters.

*How it works, with equations and sources*

**Why it matters:** A drone might have enough charge for a task but not enough to keep coordinating the swarm for long. We account for that using energy coverage time: how much longer it can serve at its current rate of energy use. It’s one of the six criteria for choosing a Fog Head.

**Technical:** We use the rotary-wing power model from Zeng et al. (2019), which accounts for blade-profile, induced and parasitic power. With the parameters in our paper, a drone consumes P₀ + Pᵢ = 870.5 W while hovering and about 779 W at 12 m/s. Computing consumes just 10 W, so flight accounts for most of the energy budget.

```
P(V) = P₀(1 + 3V²/U²) + Pᵢ(√(1 + V⁴/4v₀⁴) − V²/2v₀²)^½ + ½·d₀ρA·V³     ECT = E / P
```

**What to look for in 3D**

- Speed runs across the chart and power runs up it.
- The drone circles at the speed you set. The dot shows how much power that takes.
- Turn up the power and the battery drains faster. You're seeing that happen at 60× speed.

**Where to read more**

- [Using less energy in rotary-wing flight (Zeng et al., 2019)](https://doi.org/10.1109/TWC.2019.2902559) · Research paper

**Controls, in-scene labels and readouts** ({…} = live value):

- How fast to fly
- how fast →
- power used ↑
- lowest power ≈ {…} m/s
- battery left
- hovering
- At {…} m/s it takes {…} W. Hovering takes {…} W. / Air time on a full 234 kJ battery {…} min

#### What if a drone breaks down mid-job?
*Nav label: Odds of finishing*

What are the chances that a drone can finish its task without its computer or radio link failing? That’s what we call reliability. The more time a task spends uploading and computing, the longer it’s exposed to potential failures.

> A spare key is useful because losing the first one doesn’t necessarily leave you locked out.

*How it works, with equations and sources*

**Why it matters:** Reliability is one of the criteria for selecting the Fog Head. We also give every task a separate backup drone in Stage 2, so a single failure doesn’t have to mean losing the task.

**Technical:** We model compute failures at rate λ_j and link failures at rate μ_j, with rates that vary from one UAV to another. Reliability decreases exponentially with the time spent computing (l_k / F_j) and uploading (B_k / TR).

```
R_k,j = exp(−λ_j · l_k / F_j − μ_j · B_k / TR_i,j)
```

**What to look for in 3D**

- There are 12 pairs. In each, the main drone is on the left and its backup is on the right.
- Drones drop out at random. A pair's link only goes red when both drones are down.
- Dark shows the odds for one drone. Orange-red shows the odds with a backup.

**Where to read more**

- [How the exponential distribution works (Wikipedia)](https://en.wikipedia.org/wiki/Exponential_distribution) · Start here
- [How engineers build in redundancy (Wikipedia)](https://en.wikipedia.org/wiki/Redundancy_(engineering)) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- How often drones fail
- Start over
- odds of still working ↑
- time passing →
- At {…} s, {…}/12 main drones are still going, and {…}/12 jobs are still covered with backups. / Predicted odds · one drone {…}% · pair {…}%

#### How much work is waiting, and how much room is left?
*Nav label: Jobs & free memory*

A drone has two practical limits: how much work it already has waiting, and how much memory it has available. Workload measures the former; memory efficiency describes the latter. Both change as tasks arrive and finish.

> Think of two checkout counters getting the same number of customers. If one cashier works faster, the queue at that counter is likely to stay shorter.

*How it works, with equations and sources*

**Why it matters:** Sending more work to a drone with a long queue and little memory left can make delays worse. We wouldn’t want that drone coordinating the rest of the swarm either.

**Technical:** Workload W_j is the sum of the CPU cycles queued on drone j. A higher workload counts against it. Memory efficiency ME_j combines available primary memory and storage, using weights α and β. We normalise the result and clip it to the range [0, 1].

```
W_j = Σ queued cycles     ME_j = clip([α(MP_tot − MP_occ) + β(MS_tot − MS_occ)] / ME_norm, 0, 1)
```

**What to look for in 3D**

- Both drones get the very same jobs.
- The stacks are their queues. Each block is a job.
- The flat bar shows memory, dark for used and light for free. Watch the weaker drone on the right fall behind.

**Where to read more**

- [How queues behave (Wikipedia)](https://en.wikipedia.org/wiki/Queueing_theory) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- Jobs coming in
- Tier 1 · fast · 8 GB
- Tier 2 · slow · 4 GB
- Faster drone · {…} jobs in line, workload {…} units, ME {…} / Slower drone · {…} jobs in line, workload {…} units, ME {…}

### Stage 1 · Electing the Fog Head

#### What the swarm asks each drone
*Nav label: The six readings*

If you had to choose one drone to coordinate the swarm, what would you want to know about it? We ask each drone for six readings. For four of them, including remaining energy, higher is better. For delay and workload, we want lower values.

> A full battery is useful, but it doesn’t tell you whether the drone is reliable, responsive or already overloaded. We need the full picture.

*How it works, with equations and sources*

**Why it matters:** The Fog Head has to handle requests from the entire swarm. We want a drone that can respond quickly, has resources to spare, is reliable and can stay airborne long enough to do the job.

**Technical:** We use six criteria: residual energy E_res (+), memory efficiency ME (+), reliability R (+), controller-service delay D_ctrl (−), workload W (−) and energy coverage time ECT (+). Each available UAV contributes one row to the decision matrix X(t). The plus and minus signs indicate whether higher or lower values are preferable.

```
x_j(t) = [E_res, ME, R, D_ctrl, W, ECT]      X(t) = one row per available UAV
```

**What to look for in 3D**

- Look for six coloured bars around each drone, one for each criterion.
- The bars move as the battery runs down and jobs come and go.
- The key tells you what each colour means.

**Where to read more**

- [How to weigh several criteria (Wikipedia)](https://en.wikipedia.org/wiki/Multiple-criteria_decision_analysis) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- Higher is better
- Lower is better
- Key entries: E · Battery left, ME · Memory free, R · Chance of staying online, T · Flight time left (higher is better); D · Control lag, WL · Work in line (lower is better)

#### How a Kalman filter settles jumpy readings
*Nav label: Smoothing with Kalman*

The readings we get from the drones aren’t perfectly stable. They fluctuate as the drones move and their workload changes. A Kalman filter maintains an estimate of each reading. With a fixed gain, it updates that estimate by moving a fraction of the way toward each new measurement.

> Think of stepping on a bathroom scale that gives you a slightly different number each time. You probably wouldn’t take one unusual reading at face value.

*How it works, with equations and sources*

**Why it matters:** We don’t want a momentary fluctuation to make an otherwise suitable Fog Head look like a bad choice. Filtering helps us avoid reacting too strongly to individual readings.

**Technical:** The paper applies a steady-state Kalman filter separately to every criterion of every drone, with a fixed gain K_q for each criterion. For a newly available drone, the first measurement becomes the initial estimate. Subsequent estimates are clamped to the criterion’s operating bounds [x⁻, x⁺]. The interactive example shows the textbook filter approaching that steady-state gain.

```
x̂(t) = x̂(t − Δt) + K_q · [x(t) − x̂(t − Δt)]      x̃ = min(max(x̂, x⁻), x⁺)
```

**What to look for in 3D**

- The brown dots coming in from the right are noisy readings.
- The thin line shows the true value, which the filter can't see directly.
- Follow the orange-red tube for the filter's guess. The gold rod at the right shows its latest correction.

**Where to read more**

- [A look inside the Kalman filter, in pictures](https://www.bzarg.com/p/how-a-kalman-filter-works-in-pictures/) · Start here
- [Kalman’s original paper on linear filtering (1960)](https://doi.org/10.1115/1.3662552) · Research paper

**Controls, in-scene labels and readouts** ({…} = live value):

- How noisy the readings are
- How uncertain each reading is (R)
- K (weight on new reading)
- High K tracks readings closely, so the guess jumps around.
- Low K keeps the guess smooth and takes longer to catch up.
- Here the guess stays smooth and still catches up.
- With a gain of K = {…}, the guess moves {…}% of the way toward each new reading. / {…}

#### How MEREC works out what matters most
*Nav label: Weighting with MEREC*

We know which six criteria to look at. But should we care equally about all of them? MEREC helps answer that by leaving out one criterion at a time and measuring how much the overall scores change. A criterion gets more weight when removing it makes a bigger difference.

> Imagine comparing laptops without looking at their battery life. If that barely changes your evaluation, battery life probably wasn’t doing much to distinguish them in the first place.

*How it works, with equations and sources*

**Why it matters:** Instead of assigning the six criteria fixed weights by hand, we let the data help determine their relative importance. Those weights can change as the swarm’s conditions change.

**Technical:** MEREC stands for Method based on the Removal Effects of Criteria. We first normalise each criterion using its distance from the ideal, n = |x̃ − x*| / (x⁺ − x⁻). We calculate a score for each drone using all six criteria, then calculate it again without criterion q. The total change across the drones determines q’s relative weight. Criteria with very little variation between drones are neutralised first.

```
S_j = ln(1 + ⅙ Σ |ln n_j,q|)     e_q = Σ_j |S_j^(−q) − S_j|     w_q = e_q / Σ e
```

**What to look for in 3D**

- The grid has 5 drones and 6 criteria. Height shows the value.
- Watch a criterion column lift out. On the right, dark bars show the original scores and orange-red outlines show the scores without that criterion.
- A wider gap makes that criterion's weight bar grow taller at the front.

**Where to read more**

- [How MEREC works (Symmetry, 2021)](https://doi.org/10.3390/sym13040525) · Research paper
- [How to weigh several criteria (Wikipedia)](https://en.wikipedia.org/wiki/Multiple-criteria_decision_analysis) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- score for each drone
- factor weights
- Try new readings
- Here are the weights ·
- Leave out {criterion} and you get {…} of the total shift in scores. That gives it a weight of {…}%
- (Weights listed as E / ME / R / D / WL / T with %)

#### When does the KL gate open?
*Nav label: When to re-rank*

We check the criteria every 100 ms, but that doesn’t mean we need to rank the entire swarm every time. The KL gate asks whether the weights have changed enough to justify doing it again. If not, we can keep the current ranking and Fog Head.

> You wouldn’t recalculate your route every time traffic slows for a second. You would if the conditions had changed substantially.

*How it works, with equations and sources*

**Why it matters:** Avoiding unnecessary rankings helps keep the selection process lightweight. As the swarm grows from 10 to 80 drones, the selector takes just 0.061 to 0.087 ms per 100 ms control period.

**Technical:** Since the MEREC weights are non-negative and sum to 1, we can treat them as a probability distribution. Kullback–Leibler (KL) divergence measures the change between this period’s weights and the previous ones. The ranking runs when D_KL > 0.05, at start-up, or if the Fog Head becomes unavailable or falls below its minimum charge.

```
D_KL(w_k ‖ w_k−1) = Σ_n w_n,k · ln(w_n,k / w_n,k−1)  >  0.05  →  open
```

**What to look for in 3D**

- The back row shows the previous weights. The front row shows the new ones.
- The left meter shows the KL difference. The gold ring marks 0.05.
- Cross that ring and the doors open. The SPOTIS box lights up to rank the drones again.

**Where to read more**

- [How to think about KL divergence (Count Bayesie)](https://www.countbayesie.com/blog/2017/5/9/kullback-leibler-divergence-explained) · Start here
- [What KL divergence measures (Wikipedia)](https://en.wikipedia.org/wiki/Kullback%E2%80%93Leibler_divergence) · Reference guide

**Controls, in-scene labels and readouts** ({…} = live value):

- How far weights move each check
- Make a big change
- previous weights
- current weights
- Rank again with SPOTIS
- → open, rank the drones again
- → closed, keep the Fog Head
- KL for this check {…} {…} / The gate stayed closed on {…}% of {…} checks so far.

#### How SPOTIS scores each drone
*Nav label: Ranking with SPOTIS*

What would an ideal Fog Head look like? It would have a full battery, excellent reliability, plenty of memory, low delay and no work waiting. SPOTIS gives each drone a score based on how far it is from that ideal. The smaller the score, the better.

> It’s like marking answers against the same answer key. Adding another student’s paper doesn’t change the key you’re using to mark the others.

*How it works, with equations and sources*

**Why it matters:** With fixed criterion bounds and weights, adding or removing a drone doesn’t change the relative ranking of the others. That’s how SPOTIS avoids rank reversal.

**Technical:** SPOTIS stands for Stable Preference Ordering Towards Ideal Solution. We specify fixed [min, max] bounds for each criterion. The ideal value is the maximum for a benefit criterion and the minimum for a cost criterion. Each score is a weighted, normalised Manhattan (L1) distance from that ideal. The drone with the lowest score is ranked first.

```
S_x = Σ_n w_n · |x̂_n − s*_n| / (max_n − min_n)       head = argmin_x S_x
```

**What to look for in 3D**

- The box shows the fixed scorecard with one direction per criterion. It shows 3 of the 6 so it fits in 3D.
- The gold star is the ideal. Each drone follows the three axes toward it. The coloured stretches show how far it travels.
- Move the weights and the stretches get thicker or thinner. Add or remove a drone and the other scores stay put.

**Where to read more**

- [How the authors rank with SPOTIS (FUSION 2020)](https://doi.org/10.1109/FUSION45008.2020.9190347) · Research paper
- [How rankings can reverse (Wikipedia)](https://en.wikipedia.org/wiki/Rank_reversals_in_decision-making) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- ideal Fog Head
- more charge →
- more reliable ↑
- less work (farther back)
- How much battery matters
- How much reliability matters
- How much workload matters
- Bring in a drone
- Take out the top drone
- Closest to the ideal first ·
- Drone labels: ★ U{n}  {score}

#### When is a handover worth it?
*Nav label: When to hand over*

Even if another drone gets a better score, we might be better off keeping the current Fog Head. A handover requires setting up the new controller and synchronising it with the rest of the swarm. The time saved by switching needs to be greater than the time the switch itself costs.

> Imagine changing checkout lines to save two seconds when walking to the other line would take five. You’re better off staying where you are.

*How it works, with equations and sources*

**Why it matters:** A swarm that keeps changing its coordinator creates unnecessary control traffic and disrupts service. Avoiding low-value handovers makes the system more stable.

**Technical:** A newly elected Fog Head must serve for a minimum tenure. After that, we switch only if the gain G (the controller delay saved over a look-ahead horizon) exceeds the cost C of setup and state synchronisation with the other N − 1 drones. If the head becomes unavailable or falls below its charge threshold, the next drone in the ranking takes over immediately. In this demo, a simple score margin illustrates the handover principle.

```
switch  ⇔  G > C,    C = T_setup + (N − 1) · L_sync / R      (or Fog Head unavailable / low charge)
```

**What to look for in 3D**

- Follow each drone's score over time. Lower is better.
- The shaded band sits just under the Fog Head's line. A challenger has to go below the band to take over.
- Each gold post marks a handover. See how many you get with the band and how many you get without it.

**Controls, in-scene labels and readouts** ({…} = live value):

- Lead needed to take over
- Drone A
- Drone B
- lower score wins ↓
- With a margin, {…} handovers · without it, {…} / Holding the radio now · Drone {…}

### Stage 2 · Routing every task

#### What matters about a drone for this job?
*Nav label: The 16 task features*

A drone that’s a great fit for one task may be a poor fit for the next. Whenever a new task arrives, we build a fresh description of each drone using 16 features. They tell us about its battery and workload, where it is, how long the task would take and how much time would remain before the deadline.

> The closest taxi for one passenger could be too far away to pick up another. It depends on who needs the ride.

*How it works, with equations and sources*

**Why it matters:** We’re not looking for the best drone in general. We’re looking for a good drone for the particular task we need to process right now.

**Technical:** Each task–drone pair has 16 features: battery, queued workload, task workload, queue occupancy, queueing delay, projected utilisation, hardware tier, memory efficiency, task reliability, distance, uplink delay, execution delay, predicted completion, deadline slack, normalised slack and predicted energy. We standardise each feature using a running mean and standard deviation.

```
x_k,j ∈ ℝ¹⁶ = [energy & load | timing | deadline & risk | node & link]      x̃ = (x − μ) / (σ + ε)
```

**What to look for in 3D**

- The brown cube is the job moving around.
- Each drone gets a column of 16 cells in four groups. Bright orange-red means a high value.
- Notice how the distance and delay cells follow the job while the battery cells stay put.

**Where to read more**

- [How FODAS schedules jobs (FMEC 2024)](https://doi.org/10.1109/FMEC62297.2024.10710250) · Research paper

**Controls, in-scene labels and readouts** ({…} = live value):

- energy & load
- deadline & risk
- node & link
- timing
- This job is {…}% of the max size. As it moves, distance and delay change (timing, slack and distance). The drone-state cells stay put.

#### How the admission mask narrows the field
*Nav label: Who makes the cut?*

There’s no point asking the policy to choose a primary drone that’s almost out of battery or is already predicted to miss the deadline. We remove those drones first, leaving a safety margin of 25 ms, and pass the three best eligible candidates to the policy.

> If you need a ride in five minutes, there’s no point comparing drivers who can’t get to you in time.

*How it works, with equations and sources*

**Why it matters:** The policy doesn’t have to spend time learning to avoid choices we already know are unsuitable. Screening candidates simplifies training and provides explicit constraints during deployment.

**Technical:** A drone is eligible as the primary only if its state of charge is at least 30% and its predicted completion time is no later than the deadline minus 25 ms. We score the eligible drones using G, favouring slack and reliability and penalising utilisation, queueing and energy. The three highest-ranked candidates form the primary candidate set. The backup may be any other drone with at least 15% charge.

```
eligible_j = [SOC_j ≥ 0.30] ∧ [D_k,j ≤ d_k − 25 ms]     C_k = top-3 by G_k,j     backup: SOC_j ≥ 0.15
```

**What to look for in 3D**

- Eight drones line up with their battery levels and predicted delays.
- Move the deadline and watch the drones that need too much time get ruled out.
- Drones that miss the cut sink and turn grey. The rest get a green ring and a line to the job.

**Where to read more**

- [How admission control works (Wikipedia)](https://en.wikipedia.org/wiki/Admission_control) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- Time to finish the job
- job to send
- ✗ low charge
- ✗ needs more time
- {…} of 8 drones make the cut. They need at least 30% battery and a predicted delay of {…} ms or less.

#### How self-attention lets drones size up the field
*Nav label: Putting drones in context*

A drone with a five-millisecond queue might be a good choice, but that depends on the queues of the other drones. Self-attention lets the network build a representation of each drone using information about the rest of the candidates.

> Five people ahead of you at a checkout might sound like a lot, until you notice that every other queue has ten.

*How it works, with equations and sources*

**Why it matters:** The suitability of a candidate is relative to the alternatives. Attention lets the network compare them without relying on the order they appear in, and it can process sets of different sizes.

**Technical:** We project each 16-feature row to 128 dimensions, then pass the sequence through 3 Transformer encoder layers, each with 8 attention heads and a feed-forward dimension of 256. We omit positional encodings so the order of the candidates doesn’t matter. Mean pooling produces a shared context vector for the actor and critic.

```
Attention(Q, K, V) = softmax(QKᵀ / √d) · V
```

**What to look for in 3D**

- Six drones form a ring, with a vector of 4 bars under each.
- The gold ring marks the drone we're looking at. Thicker lines get more attention, and all the percentages add up to 100%.
- The bars above that drone mix the others’ values, weighted by how much attention each gets.

**Where to read more**

- [See inside a Transformer (Jay Alammar)](https://jalammar.github.io/illustrated-transformer/) · Start here
- [The original Transformer paper (2017)](https://arxiv.org/abs/1706.03762) · Research paper
- [Learning to route with attention (2019)](https://arxiv.org/abs/1803.08475) · Research paper

**Controls, in-scene labels and readouts** ({…} = live value):

- Focus on the next drone
- Drone labels: U1–U6, "(selected)", {…}%
- {…} pays most attention to {…}. The bars above it blend everyone’s values, giving more weight to the drones it pays more attention to.

#### The actor picks and the critic weighs in
*Nav label: Picking & judging*

The actor and critic have two different jobs. The actor decides which drone to assign as the primary, then which one to keep as its backup. The critic estimates the return we can expect from the current situation.

> Think of chess. The player decides which move to make. A coach can help them understand how promising the current position is.

*How it works, with equations and sources*

**Why it matters:** During training, the critic provides a baseline. Comparing what actually happens with what the critic expected helps the actor learn which decisions to make more or less often.

**Technical:** The actor makes the decisions sequentially. First, π_p selects a primary from the top three candidates. Then π_b selects a different drone with at least 15% charge, conditioned on the chosen primary. The critic estimates V(s) from the shared context. During training, we sample actions from the policy; during evaluation, we select them greedily.

```
π(p, b | s) = π(p | s) · π(b | s, p)        V(s) ≈ E[return | s]
```

**What to look for in 3D**

- The drones on the left feed the network in the middle. Dots are neurons and pulses are signals.
- Up top, the actor's bars show one probability per drone. It picks a primary (P), rules it out, then picks a backup (B).
- The critic's gauge at the bottom shows how good the situation looks.

**Where to read more**

- [How actors, critics and policy updates work (Spinning Up)](https://spinningup.openai.com/en/latest/spinningup/rl_intro2.html) · Start here
- [A guide to policy gradient methods (Lilian Weng)](https://lilianweng.github.io/posts/2018-04-08-policy-gradient/) · Reference guide

**Controls, in-scene labels and readouts** ({…} = live value):

- actor picks the drone
- critic estimates the return
- ruled out
- P / B (primary / backup markers)
- The network takes in the swarm…
- The actor picks main drone U{…}.
- The main drone is out of the running. The actor picks backup {…}.
- The critic expects {…} in future reward.

#### How a job earns or loses points
*Nav label: Scoring the job*

How does the policy know if it made a good decision? We give it a reward based on what happened. Finishing on time earns a bonus; missing the deadline costs points. Finishing with time to spare adds to the reward, while queueing, wasted computation and slow uploads reduce it.

> A delivery arriving on time is good. Getting it there earlier, without making someone wait around unnecessarily, is even better.

*How it works, with equations and sources*

**Why it matters:** The reward is what the policy learns to maximise. So it has to reflect what we actually want from the system, rather than just rewarding a task for getting done eventually.

**Technical:** The outcome determines the base reward. Deadline slack contributes positively, and queueing delay, wasted computation and uplink delay contribute negatively. Their weights are represented in the paper by α_s, α_q, α_w and α_u. The sliders in this example use illustrative values.

```
r_k = rᵒ_k + α_s·S_k − α_q·Q_k − α_w·W_k − α_u·U_k
```

**What to look for in 3D**

- Each coloured block is one part of the reward. Above the sheet, it adds points. Below, it takes them away.
- The gold bar adds it all up.
- Switch between on time and late, or move the sliders, to see what happens to the total.

**Where to read more**

- [Getting started with reinforcement learning (Spinning Up)](https://spinningup.openai.com/en/latest/spinningup/rl_intro.html) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- Switch between on time and late
- Time to spare (slack)
- Time in line
- Work that went to waste
- Time to upload
- met deadline?
- upload time
- slack
- waiting
- waste
- reward total {…}{…}
- Reward r = {…} = {…}

#### Advantage measures how things turned out
*Nav label: Estimating advantage (GAE)*

A reward tells us what happened. Advantage tells us whether it was better or worse than we expected. Generalised Advantage Estimation (GAE) looks at the current step and subsequent steps to make that estimate, giving more weight to the nearer ones.

> If you expected a B on an exam and got an A, you did better than expected. The difference between your expectation and the result is useful feedback.

*How it works, with equations and sources*

**Why it matters:** Comparing outcomes with a baseline can make policy learning more stable than learning from raw rewards alone. GAE also lets us control how much information from later steps contributes to that estimate.

**Technical:** GAE starts with the one-step temporal-difference (TD) error, δ = r + γV(s′) − V(s). It then sums future TD errors, using weights that decay by a factor of γλ per step. Here, γ is the discount factor and λ is the GAE parameter.

```
δ_t = r_t + γ·V(s_t+1) − V(s_t)        A_t = Σ_k (γλ)^k · δ_t+k
```

**What to look for in 3D**

- Follow ten steps of an episode from left to right.
- At the back, rewards point up in green or down in red. Gold beads show the critic's prediction V.
- The middle row shows the surprises δ. The highlighted step adds up those surprises with less weight farther ahead to get its advantage in the front row.

**Where to read more**

- [How GAE estimates advantage (Schulman et al., 2015)](https://arxiv.org/abs/1506.02438) · Research paper
- [How PPO uses GAE (Spinning Up)](https://spinningup.openai.com/en/latest/algorithms/ppo.html) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- How much later steps count (λ)
- Try another episode
- points earned (r)
- advantage (A)
- surprise (δ)
- better / worse
- Step {…} · advantage {…}{…}. The choice went {…} than the critic expected. / What a surprise 3 steps later counts for · (γλ)³ = {…}

#### How PPO keeps training steps small
*Nav label: Learning with PPO*

When a decision turns out better than expected, we want the policy to make it more often. When it turns out worse, we want the opposite. PPO encourages those changes without rewarding excessive ones: in this example, the clipping threshold is 20% in either direction, depending on the sign of the advantage.

> One good game is a reason to adjust your strategy. It probably isn’t a reason to throw away everything you’ve learned so far.

*How it works, with equations and sources*

**Why it matters:** Large policy updates can undo useful behaviour the network has already learned. PPO’s clipped objective discourages overly aggressive updates and helps make training more stable.

**Technical:** Proximal Policy Optimisation maximises a clipped surrogate objective using the joint primary–backup action probability. With ε = 0.20, the clipping interval for the new-to-old probability ratio is [0.8, 1.2]. The objective stops rewarding changes beyond the upper bound for positive advantages and below the lower bound for negative advantages. The value-loss and entropy weights are 0.50 and 0.01. We use Adam with a learning rate of 3 × 10⁻⁴ and clip the gradient norm at 0.5.

```
L = min( r·A ,  clip(r, 1−ε, 1+ε)·A )
```

**What to look for in 3D**

- The surface shows the PPO objective. Across is the change in likelihood (r), depth is how well the action went (A), and height is the objective.
- Blue slopes still push the update. The flat brown areas show where clipping stops the push.
- Each ball is an update. A good action rolls right and a bad one rolls left. Both stop at their clip line.

**Where to read more**

- [A walkthrough of PPO (Spinning Up)](https://spinningup.openai.com/en/latest/algorithms/ppo.html) · Start here
- [The original PPO paper (2017)](https://arxiv.org/abs/1707.06347) · Research paper

**Controls, in-scene labels and readouts** ({…} = live value):

- How far to let it move (ε)
- new ÷ old probability (r) →
- went well (A > 0)
- went poorly (A < 0)
- r = 1 − ε
- r = 1 + ε
- → clipped, so it stops here this round
- → still going up
- → still going down
- Good action’s odds ×{…}{…} / Bad action’s odds ×{…}{…}

#### What a cold backup does while it waits
*Nav label: Backup on standby*

We choose the backup at the same time as the primary, not after something has gone wrong. If the primary’s computer fails or its radio link drops, the task can be sent to the backup instead.

> Think of a substitute who is ready to play if someone on the field gets injured.

*How it works, with equations and sources*

**Why it matters:** A single failure doesn’t have to mean losing the task. Having a backup already assigned avoids spending precious time choosing a replacement after the failure.

**Technical:** The backup must be distinct from the primary and have at least 15% charge. The primary executes the task under normal conditions. If its computation or communication fails, the cold backup provides an alternative execution path and starts the task from scratch.

```
success ⇐ primary completes  ∨  (primary fails ∧ backup completes)
```

**What to look for in 3D**

- The dark drone runs the job. The bar below it shows how far along it is.
- The backup on the right is dim with its rotors idle.
- Try "Simulate main drone failure". The main drone drops, the device sends the job again and the backup wakes up to start from scratch.

**Where to read more**

- [How engineers build in redundancy (Wikipedia)](https://en.wikipedia.org/wiki/Redundancy_(engineering)) · Start here

**Controls, in-scene labels and readouts** ({…} = live value):

- device sending jobs
- main drone
- backup waiting
- Simulate main drone failure
- backup on the job
- main drone down
- The main drone went down. Sending the job again to the backup…
- The backup starts from scratch · {…}%
- The main drone is on the job · {…}%. The backup is waiting.

### Putting it together

#### See the whole swarm at work
*Nav label: Try the swarm*

Here’s what all of this looks like together: 20 drones following 4 busy IoT areas. In this demo, the swarm checks once a second which drone should coordinate it. Every new task gets a primary and a backup. Try taking the Fog Head offline and see how the others respond.

*How it works, with equations and sources*

**Why it matters:** This is where the two stages come together. You can see how choosing a stable coordinator affects the way the swarm handles incoming tasks and failures.

**Technical:** At each check, Stage 1 applies a per-node Kalman filter to the noisy readings and also smooths the MEREC weights with Kalman filtering. The KL gate (θ = 0.05) is followed by fixed-bound SPOTIS ranking and a simple score margin that approximates the paper’s gain-versus-cost handover rule. For Stage 2, this browser demo uses a weighted approximation of the trained attention-PPO policy implemented in Python (`neural.py`). It demonstrates candidate screening, control messages to the Fog Head and cold-backup failover, rather than running the trained neural network itself.

**What to look for in 3D**

- The orange-red drone with the beacon is the Fog Head. Tier 1 drones are dark, Tier 2 drones are blue and failed drones turn grey.
- The brown rings mark IoT hotspots. They drift slowly and the swarm follows.
- The small brown dots are control messages travelling to the Fog Head. Orange-red packets carry the actual task data to the selected drone.

**Controls, in-scene labels and readouts** ({…} = live value):

- first check
- holder unsafe
- weights changed enough
- Send one job
- Send 10 jobs
- Fail the lead drone
- Repair all drones
- Fog Head · U
- Current Fog Head {…} · KL gate {…} · closed for {…}% of {…} checks / Tasks finished {…} · tasks sent to backup {…} · tasks turned away {…}

---

## 6. Concept page chrome

- Breadcrumb: ← {beat name} · step {n} of {total} (numbered crumbs, current shows “{step} · {chip}”)
- Expander: How it works, with equations and sources
- Subheads: What to look for in 3D · Where to read more
- Footer buttons: ← Back · Next concept → / Next: {name} → / Back to the path →
- Toast: Concept unlocked · {concept name}

## 7. Concepts index (overlay)

- Heading: **Explore the concepts behind each part of the story**
- Close button: Close
- One row per beat: beat image, beat name, beat headline, chips for each concept in it

## 8. End screen

- Kicker: The fire’s out. Our story ends here.
- Headline: **One drone coordinates. Every task has a primary and a backup.**
- Body: That’s how the two stages work together. If you want to get into the details, you can explore each part of the framework in its own interactive model.
- Button: ✦ Explore the concepts
- Alt: or replay the story
- Big wordmark: FOGSWARM.26
- Footer links: Story · Stage 1 · Stage 2 · Failures · Results · Concepts
- Footer note: The scenes, timing and interactive examples are illustrative. Research parameters and reported results come from the paper.
- Social: Source on GitHub

## 9. Machine-readable view (terminal click)

- Close button: [ESC] CLOSE
- Nav chips: [/story] [/stage-1] [/stage-2] [/failure] [/results] [/concepts]
- Title: fogswarm :: machine-readable index
- Comment: # plain-text version of the explainer for agents, crawlers and anyone who prefers reading it this way.
- —— about
  - name........ fog swarm
  - paper....... a unified uav selection and task distribution framework
  - Stage 1..... Hybrid MCDM · every 100 ms :: report (6 readings) → filter (Kalman) → weight (MEREC) → gate (KL > 0.05) → rank (SPOTIS) → hand over (Gain > cost)
  - Stage 2..... Attention actor–critic · PPO :: describe (16 features) → filter (Battery ≥ 30%) → compare (Self-attention) → pick (Actor) → trained beforehand (PPO)
  - note........ scenes, timing and interactive examples are illustrative. research parameters and reported results come from the paper.
- —— story: [step N · {beat name}] then the beat headline + body, then concept chips (same text as section 4)
- —— concepts: “- [{short name}] — {simple}” for every concept (same text as section 5)
- Prompt: fog-head@swarm:~$
