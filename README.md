# Lumen - A Live 3D Body For Testing Wellness Trends

**[Open Lumen](https://nakulpatel0306.github.io/lumen/)** in any modern browser. Nothing to install.

Lumen is an anatomically accurate 3D human body running a live physiology model. Change
what the body is doing (exercise, heat, cold water, altitude, breathing, caffeine, a
drink) and watch the heart beat faster, the lungs breathe deeper and blood move between
organs. Then run the trends everyone swears by, like cold plunges, saunas and zone 2,
and read what the research says about each one.

![A cold plunge running on the holographic body, with the evidence verdict beside it](docs/cold-plunge.png)

## At a Glance

- **Stack:** React 19, TypeScript, three.js with React Three Fiber, Zustand, Vite, Bun
- **Platforms:** Any modern desktop or mobile browser with WebGL 2
- **Context:** Solo project, educational, not medical advice
- **State:** Complete, and open to issues and pull requests

## Features

- **Real anatomy.** Organs, vessels, airways and skeleton come from the HuBMAP Human
  Reference Atlas, expert-approved reference organs registered in one body. The full
  atlas body is nearly 7 million triangles; Lumen keeps the parts it needs at about
  470,000, compressed to 1.5 MB
- **A body that runs.** A physiology engine updates heart rate, stroke volume, blood
  pressure, breathing, blood gases, core and skin temperature, lactate and blood flow to
  each organ in quarter-second steps, with tests pinning it to textbook ranges
- **Organs that move with it.** The heart contracts on every beat, the lungs fill with
  each breath, the spleen squeezes during breath-holds, the bladder fills as the kidneys
  work, and a pulse wave runs out along the arteries at aortic speed
- **Trend check.** Nine protocols play out on the body with captions at each step: cold
  plunge, sauna, zone 2, sprint intervals, a double espresso, two drinks, box breathing,
  power breaths with a hold, and Everest without oxygen. Each ends with a graded verdict
  linked to its PubMed sources
- **Blood flow view.** Organs glow when they get more blood than at rest and grey out
  when they get less
- **Bedside monitor.** ECG, pleth and respiration traces sweep in real time, even when
  a protocol is playing at 900× speed
- **Claude tutor.** Ask about anything on screen. The tutor sees the live numbers, so it
  answers about your heart rate right now, not a textbook one. It runs in your browser
  with your own Anthropic API key
- **Quiz.** Find organs from clues on the body, and predict what a protocol will do
  before watching it happen
- **Your body settings.** Age, weight, resting heart rate, sex and fitness change the
  model's maximum heart rate, lactate threshold and how hard each protocol hits

![The heart selected, with its coronary arteries and live readings](docs/heart.png)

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
    ├── body/                # Organ facts and metrics, layout, palette, the stomach
    ├── scene/               # The 3D bay: body, hologram shader, projector, camera
    ├── ui/                  # Panels, monitor, trend check, quiz, tutor, settings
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
no stomach, so Lumen's is drawn by hand.

## License

MIT for the code. The anatomy model keeps its CC BY 4.0 license. See [LICENSE](LICENSE).
