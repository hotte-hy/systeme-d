# Wishlist

## Random ideas

- 

- Re-organize the tool bar into some sort of menu system. But not a standard menu structure.
  Maybe everything based on context menues, with some material anchors for things that
  are not visible on the screen, e.g. a "Lanes" button that you can right-click on for e.g. "New Lane".
  Advantage: everything is one click away; no multi-step navigation needed.

- More properties for rectangles, e.g. staccato vs. legato

- Introduce an input line at the top of the tool bar, where patterns can be types in a sysd pattern language.
  They can be stored in a list (that is browsable in the input line). Any defined pattern can be pasted
  using one of the paste cursors in paste mode.

## Improvements suggested by users

1. When in one of the help pages, let mouse click outside the page go back to the previous mode.

## Improvements to the two control languages

Système D has two control languages:
- **The mode language:** key mappings organized in modes, partly like vi. It should allow complete control of the
  app with the letter and digit keys alone.
- **The "standard" language:** the mouse, the toolbar, the arrow keys, Del, Enter, and Ctrl or Shift combinations.
  It should cover the most important functions in a way familiar to users of common Windows programs.

The items are ordered by how much they help, most important first.

### Standard language: closing the gaps

1. **Worksheets:** add a worksheet list to the toolbar (a drop-down of the worksheets) and a "Delete sheet" button.
   Today there is no mouse way to go to another worksheet or to delete one; only m s g and m s d do it.
2. **Lanes:** add a delete button next to each lane name, and let a drag on a lane name reorder the lanes. Today only
   lane mode r, j and k do it.
3. **Esc:** let Esc hide the paste cursor and unchoose the chosen rectangles, in every mode. Esc is the universal
   "cancel".

### Standard language: closer to common sense

4. **Ctrl+V should paste at once** at a sensible place: at the mouse pointer if the space there is free, or after
   the highlighted rectangle. Showing the paste cursor first would stay with v and p. Today Ctrl+V only shows the
   paste cursor, and Enter pastes, which no other program does.
5. **Drag the edges to resize, and the middle to move.** Dragging the left or right edge of a rectangle would
   resize it, and a plain drag on its middle would move it. Pressing and holding would still play it. Today moving
   needs Shift+drag, and resizing needs Shift+wheel, which only moves the right edge. Shift+wheel could then go back
   to scrolling sideways everywhere, as it does in most programs.
6. **Add the familiar keys:**
   - Space plays and stops, as in every audio program;
   - Ctrl+X cuts;
   - Ctrl+A chooses all rectangles between the borders, or all of them;
   - Ctrl+S saves, so that the browser's "save page" dialog doesn't open;
   - Ctrl+O opens.
7. **A right-click menu on a rectangle:** delete, copy, cut, paste here, listen, and edit the pitch, chord, X-SAMPA
   or lyric. This is how Windows users find out what they can do with an object.
8. **Fewer wheel accidents:** let the plain wheel change the pitch only of the highlighted rectangle, and scroll
   elsewhere. Alt+wheel for the pitch is another option. Today the wheel over any rectangle changes its pitch, so
   scrolling through the work changes the pitch of every rectangle that passes under the pointer.

### Mode language: making it complete

9. **Lane mode:** add keys for the selected lane's name, key, sound and volume. For example, e for the name, s for
   the sound, and digits or v for the volume. Today these need the lane's name field, the toolbar fields or the
   wheel over the volume.
10. **Ruler mode:** add a key to edit the selected ruler's ratio, and keys to shift its offset, for example s and g,
    as for the borders. Today the keys only set the ratio of a newly derived ruler (n), and only Ctrl+drag shifts a
    sub-ruler. Ruler mode j and k only reorder rulers among their siblings.
11. **Segment lines and BPM lane:** add a key to set or remove a segment line at the highlighted rectangle's edge, a
    key to show or hide the BPM lane, and a way to type a segment's own speed. Today these are done only with clicks.
12. **Files:** add keys for Save, Open, MIDI export and Score export, in sheet mode or in a new file mode. Today these
    are toolbar buttons only. The BPM field also has no key.
13. **Rectangle info:** when the mouse pointer isn't on a rectangle, show the highlighted rectangle's info in the help
    window, including its ruler and length. Then keyboard users get it as well. Today the toolbar shows its pitch,
    chord, X-SAMPA and lyric, but not its ruler and length.

### Both languages

14. **Protection against stray letters:** every letter typed outside a field is a mode command. In the default
    depeche mode, a stray d deletes the highlighted rectangle and a stray r recreates its rulers. Ctrl+click and
    Ctrl+V also switch the mode without being asked. A user who doesn't know the modes changes the work without
    noticing. Possible remedies:
    - the mode field shows the current mode more clearly;
    - a first-time hint explains that letters are commands;
    - as a stronger option, a "standard" mode in which letters do nothing, so that users who never type m see no
      surprises.
