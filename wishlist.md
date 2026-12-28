# Wishlist

## Random ideas

1. Introduce an input line at the top of the tool bar, where patterns can be types in a sysd pattern language.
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
2. **Borders:** add a mouse way to show the borders. For example, Alt+drag along the rulers could set both borders.
   Dragging a border's handle already moves it, but only border mode shows the borders, so Ctrl+click, which only
   chooses rectangles between the borders, mostly ends in a warning for standard users. Loop playback between the
   borders has the same gap.
3. **Lanes:** add a delete button next to each lane name, and let a drag on a lane name reorder the lanes. Today only
   lane mode r, j and k do it.
4. **Esc:** let Esc hide the paste cursor and unchoose the chosen rectangles, in every mode. Esc is the universal
   "cancel".
5. **Backspace:** let Backspace do what Del does, where it doesn't mean "take back a digit". On a Mac, the "delete"
   key sends Backspace, so Del doesn't work there today.

### Standard language: closer to common sense

6. **Ctrl+V should paste at once** at a sensible place: at the mouse pointer if the space there is free, or after
   the highlighted rectangle. Showing the paste cursor first would stay with v and p. Today Ctrl+V only shows the
   paste cursor, and Enter pastes, which no other program does.
7. **Drag the edges to resize, and the middle to move.** Dragging the left or right edge of a rectangle would
   resize it, and a plain drag on its middle would move it. Pressing and holding would still play it. Today moving
   needs Shift+drag, and resizing needs Shift+wheel, which only moves the right edge. Shift+wheel could then go back
   to scrolling sideways everywhere, as it does in most programs.
8. **Add the familiar keys:**
   - Space plays and stops, as in every audio program;
   - Ctrl+X cuts;
   - Ctrl+A chooses all rectangles between the borders, or all of them;
   - Ctrl+S saves, so that the browser's "save page" dialog doesn't open;
   - Ctrl+O opens.
9. **A right-click menu on a rectangle:** delete, copy, cut, paste here, listen, and edit the pitch, chord, X-SAMPA
   or lyric. This is how Windows users find out what they can do with an object.
10. **Fewer wheel accidents:** let the plain wheel change the pitch only of the highlighted rectangle, and scroll
    elsewhere. Alt+wheel for the pitch is another option. Today the wheel over any rectangle changes its pitch, so
    scrolling through the work changes the pitch of every rectangle that passes under the pointer.

### Mode language: making it complete

11. **Lane mode:** add keys for the selected lane's name, key, sound and volume. For example, e for the name, s for
    the sound, and digits or v for the volume. Today these need the lane's name field, the toolbar fields or the
    wheel over the volume.
12. **Ruler mode:** add a key to edit the selected ruler's ratio, and keys to shift its offset, for example s and g,
    as for the borders. Today the keys only set the ratio of a newly derived ruler (n), and only Ctrl+drag shifts a
    sub-ruler. Ruler mode j and k only reorder rulers among their siblings.
13. **Segment lines and BPM lane:** add a key to set or remove a segment line at the highlighted rectangle's edge, a
    key to show or hide the BPM lane, and a way to type a segment's own speed. Today these are done only with clicks.
14. **Files:** add keys for Save, Open, MIDI export and Score export, in sheet mode or in a new file mode. Today these
    are toolbar buttons only. The BPM field also has no key.
15. **Rectangle info:** when the mouse pointer isn't on a rectangle, show the highlighted rectangle's info in the help
    window, including its ruler and length. Then keyboard users get it as well. Today the toolbar shows its pitch,
    chord, X-SAMPA and lyric, but not its ruler and length.

### Both languages

16. **Protection against stray letters:** every letter typed outside a field is a mode command. In the default
    depeche mode, a stray d deletes the highlighted rectangle and a stray r recreates its rulers. Ctrl+click and
    Ctrl+V also switch the mode without being asked. A user who doesn't know the modes changes the work without
    noticing. Possible remedies:
    - the mode field shows the current mode more clearly;
    - a first-time hint explains that letters are commands;
    - as a stronger option, a "standard" mode in which letters do nothing, so that users who never type m see no
      surprises.
