# Shape & Sound — a Just Shapes & Beats style browser game

A small browser bullet-hell arcade inspired by **Just Shapes & Beats**: dodge the pink, survive to the music, and beat three bosses. Everything is generated in code — the music is synthesized live with the Web Audio API, so there are no audio or image files at all.

## How to run

Open index.html in any modern browser (double-click it), or serve the folder with any static server and open it there. No build step, no dependencies.

## Controls

- **WASD / Arrow keys** — move
- **Space / Shift** — dash (short burst with brief invincibility)
- **Esc / P** — pause (Q from pause quits to menu)
- **Mouse** — menu navigation, keys 1–3 also pick a chapter

## The rules

- Everything **PINK** kills you. Everything **white** is yours.
- You have **3 HP**. A hit takes one; at zero you restart from the last checkpoint (each level has three).
- Pink dangers: beams, spikes, saws, orbiting saws, walls, expanding ring waves, projectiles, homing orbs, giant pink words, and a pink flood with one moving safe circle.

## Chapters

1. **CHAPTER 1 — FIRST CONTACT** — boss: THE CORRUPTED ONE (rolling circle, projectile fans, ring waves, orbiting saws)
2. **CHAPTER 2 — THE GRASP** — boss: THE GRASP (giant hand: half-screen slams, finger pokes, chase phase)
3. **FINAL CHAPTER — THE SOURCE** — boss: THE SOURCE (morphing shape: laser grid, rings with gaps, the final storm)

All attacks are synced to the beat of each synthesized track (120 / 128 / 140 BPM), and progress is saved in the browser via localStorage.

## Tech

- Pure HTML5 Canvas + vanilla JavaScript, fixed 1280x720 playfield scaled to the window
- Music synthesized in real time: kick, hats, snare, bass, arpeggio, crashes — scheduled ahead of time on the AudioContext clock
- Every hazard and boss attack fires on integer beats of the song, so the choreography always matches the music

## Files

    index.html        entry point + shared math helpers
    css/style.css     page styling
    js/audio.js       Web Audio synth + beat clock
    js/particles.js   particles, screen shake, flashes
    js/player.js      the little square
    js/hazards.js     all pink dangers
    js/bosses.js      the three bosses
    js/levels.js      chapters, tracks, hazard scripts, story text
    js/ui.js          menu, HUD, pause, story, win screen
    js/main.js        game loop, scenes, input, collisions

## Credits

Inspired by *Just Shapes & Beats* by Berzerk Studio. This is a fan-made tribute clone built for learning purposes; all code is original.
