<div align="center">

# Birthday Bingo

An animated, browser-based bingo caller built for parties and live events.

</div>

![Birthday Bingo desktop interface](docs/screenshots/app-desktop.png)

## Overview

Birthday Bingo provides everything needed to host a complete 75-ball bingo game from a single browser window. It combines a live number board, prize management, winner announcements, sound effects, automatic progress recovery, and animated tie-breakers.

The application is built with plain HTML, CSS, and JavaScript. There is no build step and no package installation is required.

## Features

- Random draws from 1 to 75 without duplicate numbers
- Full B–I–N–G–O board with current, called, and pending states
- Recent-number history and remaining-number counter
- Prize tracking for rows, columns, and a full card
- Winner registration, confirmation, and locking
- Animated roulette wheel for tie-breakers
- Heads or tails tie-breaker for two players
- Browser-generated sound effects and spoken announcements
- Individual audio controls for every sound category
- Automatic game recovery through `localStorage`
- Optional text log of every called number
- Responsive layout for desktop, tablet, and mobile screens

## Responsive previews

<div align="center">
  <img src="docs/screenshots/app-responsive.png" width="55%" alt="Birthday Bingo tablet layout">
  <img src="docs/screenshots/app-mobile.png" width="35%" alt="Birthday Bingo compact layout">
</div>

## Getting started

### Requirements

- Python 3
- A modern web browser

The local server uses only Python's standard library, so there are no dependencies to install.

### Run the application

From the project directory, start the server with:

```powershell
py server.py
```

If the Python launcher is not available, use:

```powershell
python server.py
```

Then open [http://localhost:5501](http://localhost:5501) in your browser.

To use a different port:

```powershell
$env:PORT=8080
py server.py
```

> The `index.html` file can also be opened directly. However, the called-number log requires the Python server.

## How to use

1. Select **Sortear Número** (Draw Number) to begin the game.
2. Follow called numbers on the central board.
3. Select a category in the **Prêmios** (Prizes) panel.
4. Enter the winner's name and confirm the prize.
5. If multiple players share a prize, launch a tie-breaker.
6. Open the settings panel to control audio or reset the game.

Game progress is saved automatically and restored after a page refresh. Resetting the game clears both the browser state and `numeros_sorteados.txt`.

## Customization

| File | Purpose |
| --- | --- |
| `index.html` | Page title, event label, subtitle, and document structure |
| `style.css` | Color palette, typography, spacing, animations, and responsive rules |
| `script.js` | Draw logic, prize definitions, tie-breakers, and background image weights |
| `audio.js` | Speech synthesis and generated sound effects |
| `star-images/` | Decorative images used inside the animated background stars |
| `server.py` | Local server, port configuration, and draw logging |

Visual design tokens are located in the `:root` block of `style.css`. Background image frequency can be adjusted through the `STAR_IMAGES` weights in `script.js`.

## Project structure

```text
.
├── docs/
│   └── screenshots/          # README screenshots
├── star-images/              # Animated background artwork
├── index.html                # Application markup
├── style.css                 # Styles and animations
├── script.js                 # Game logic and interface rendering
├── audio.js                  # Speech and sound effects
├── server.py                 # Local server and number logging
├── numeros_sorteados.txt     # Generated draw history
└── bingo-aniversario.jsx     # Earlier React prototype, not used at runtime
```

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- Web Audio API
- Web Speech API
- Python 3 `http.server`

Google Fonts is used for the primary typography. If the fonts cannot be downloaded, the interface remains functional with its configured fallback fonts. Chrome or Edge is recommended for the most consistent audio and speech support.
