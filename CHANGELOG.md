# Changelog

## v1.0.0 — first release

- The board: four team cards to start (Red Pandas, Blue Whales,
  Golden Eagles, Green Turtles), each with its own colour, an
  enormous score, and big +1 / +5 / +10 and −1 buttons. Scores never
  go below zero, and the score gives a little pop when it changes.
- The crown: the leading team is marked with a crown, automatically —
  every tied leader wears it, and nobody does while all scores are
  zero.
- Rename in place: click a team name, type, and press Enter (Esc
  cancels, an empty name keeps the old one). Add up to six teams or
  remove down to two.
- Winning target: Off, 10, 20 (the default), 30, 50 or 100. When a
  team reaches it, a champions banner ("{Team} wins!") appears with
  a rising fanfare, and Play again resets the game. If the winning
  team's score drops back below the target, the banner clears.
- Sound: a short blip on every score change (higher up, lower down)
  and the fanfare on a win, with a Sound switch. Sound is off the
  record — the switch is not saved.
- Scores auto-save: team names, scores and the target are kept in
  the browser (localStorage `teampoints_state`) and survive a
  refresh, a closed tab, or a new day.
- Reset scores is two-step: the button turns into "Sure?" first, so
  a stray tap never wipes a game.
- Keyboard: F fullscreen. Tab title shows "{Team} wins!" while the
  banner is up. Screen-reader announcements for wins, teams added or
  removed, and resets.
- Built on the ClassTimer+ design template (shadcn/ui, neutral,
  Geist), one screen, no card title block.
