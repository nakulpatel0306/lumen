# Lumen - A Live 3D Body For Studying Physiology

**[Open Lumen](https://nakulpatel0306.github.io/lumen/)** in any modern browser. Nothing to install.

Lumen is a study tool for medicine and the health sciences: an anatomically accurate 3D
human body running a live physiology model. Turn it, peel off its layers and watch blood
move through the full arterial and venous tree. Then run physiology labs (heat stress,
maximal exercise, hypobaric hypoxia, ethanol pharmacokinetics and more) and see every
organ and vital sign respond.

![The circulation with the organs hidden: arteries and veins from the aortic arch to the feet](docs/circulation.png)

## At a Glance

- **Stack:** React 19, TypeScript, three.js with React Three Fiber, Zustand, Vite, Bun
- **Platforms:** Any modern desktop or mobile browser with WebGL 2
- **Context:** Solo project, a teaching model, not a clinical tool
- **State:** Complete, and open to issues and pull requests

## Features

- **Real anatomy.** Organs, trunk vessels, airways and skeleton come from the HuBMAP
  Human Reference Atlas, expert-approved reference organs registered in one body. The
  full atlas body is nearly 7 million triangles; Lumen keeps the parts it needs at about
  470,000, compressed to 1.6 MB
- **The whole circulation.** The atlas stops at the trunk, so Lumen carries the arteries
  and veins on into the arms, legs, neck and head: about 40 named vessels on each side,
  from the subclavian and femoral arteries to the palmar arch, dorsalis pedis, cerebral
  arteries and dural sinuses, traced against the atlas's own skin and bones. Vessels are
  coloured by the blood they carry, so the pulmonary arteries are blue
- **Blood that moves.** Red cells stream through every vessel, surging in systole. Each
  region's stream speeds up or slows with its share of the cardiac output, so the legs
  rush during a sprint and the skin's vessels open up in a sauna. Hover any vessel to
  name it
- **A body that runs.** A physiology engine updates heart rate, stroke volume, blood
  pressure, breathing, blood gases, core and skin temperature, lactate and blood flow to
  each organ in quarter-second steps, with tests pinning it to textbook ranges
- **Organs that move with it.** The heart contracts on every beat, the lungs fill with
  each breath, the spleen squeezes during breath-holds, the bladder fills as the kidneys
  work, and a pulse wave runs out along the arteries, swelling each wall as it passes
- **Turn it, strip it.** Snap to front, left, back or right, step round 45° at a time, or
  let it spin. Toggle skin, bones, organs and vessels on and off
- **Physiology labs.** Nine guided experiments grouped by system: steady-state and
  maximal exercise, cold water immersion and heat stress, paced breathing,
  hyperventilation and apnea, hypobaric hypoxia, and caffeine and ethanol
  pharmacokinetics. Each opens with learning objectives, captions every step, charts the
  key variables and closes with key points. An evidence check grades popular claims
  against PubMed sources
- **Blood flow view.** Organs glow when they get more blood than at rest and grey out
  when they get less
- **Bedside monitor.** ECG, pleth and respiration traces sweep in real time, even when
  a lab is playing at 900× speed
- **Claude tutor.** Ask about anything on screen. The tutor sees the live numbers and
  explains them at a preclinical level, tying them to the Fick principle, the alveolar
  gas equation or the baroreflex where it helps. It runs in your browser with your own
  Anthropic API key
- **Quiz.** Find organs from clues on the body, and predict what a lab will do before
  watching it happen
- **Patient settings.** Age, weight, resting heart rate, sex and fitness change the
  model's maximum heart rate, lactate threshold and how hard each lab hits

![The maximal exercise lab in blood flow view, with objectives, a live chart and the step caption](docs/lab.png)

## How the Model Works

Each variable moves toward a target with a first-order lag, the way the body's control
loops behave. The targets come from standard physiology: West's barometric formula and
the alveolar gas equation for oxygen at altitude, a Severinghaus saturation curve shifted
by pH, CO₂ and temperature, Henderson-Hasselbalch for blood pH, Tanaka's formula for
maximum heart rate, Widmark for alcohol, and first-order absorption with a five-hour
half-life for caffeine. Cold shock is driven by how fast the skin cools, not how cold it
is, which is why the first minute in cold water is the dangerous one.

The display runs on its own real-time clock, so heartbeats and breaths always look
physiological even when the simulation is fast-forwarding a six-hour night out.

## Project Structure

```
.
├── public/body.glb          # HRA anatomy, simplified and meshopt-compressed
├── scripts/extract-body.ts  # Rebuilds body.glb from the HRA united male body
└── src/
    ├── sim/                 # Physiology engine, gas exchange, protocols, runtime clock
    ├── body/                # Organ facts, layout, palette, vessel paths, the stomach
    ├── scene/               # The 3D bay: body, circulation, hologram, projector, camera
    ├── ui/                  # Panels, monitor, labs, view controls, quiz, tutor
    ├── tutor/               # Claude client and the live simulation snapshot
    ├── state/               # UI and quiz stores
    └── styles/              # Tokens, layout, controls, panels, monitor
```

## Running Locally

```sh
bun install
bun run dev      # http://localhost:5173
bun test         # physiology engine tests
bun run build
```

The tutor needs an Anthropic API key, entered in the app. By default it is kept in
memory for the tab only; you can choose to remember it on your device.

## Credits

Anatomy from the [HuBMAP Human Reference Atlas 3D Reference Object Library](https://humanatlas.io/3d-reference-library),
licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas has
no stomach and no vessels beyond the trunk, so Lumen's stomach and peripheral vessels
are drawn by hand.

## License

MIT for the code. The anatomy model keeps its CC BY 4.0 license. See [LICENSE](LICENSE).
