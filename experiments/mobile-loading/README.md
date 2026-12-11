# Interactive loading experiment (local only)

Open `/studio-loading-preview.html?mode=full` on the existing local server.
The original index, studio scripts and styles are unchanged. Nothing is published.

This preview retains the laptop, interactive arm, plaques, Contact notebook, SoundScope
and OmniRing. Per the user's update, it removes the shoes and replaces
the eight-image photo wall with a smaller portrait-shaped olive frame bearing a
kr. monogram. The frame still opens About. Four portraits lead to a fifth card
with an explicit Open gallery button; the rest of that card does not open it.
The button supports keyboard focus, and closing the gallery returns focus to it. Portrait
images load lazily rather than competing with the desk while About is hidden.
Contact is a slim red portrait notepad, 17% narrower and 8% shorter than the
previous version, turned 30 degrees left toward seven o'clock. Visible paper
edges and nine small binding loops replace the oversized
calendar rings. The hard covers open only 18 degrees, keeping the pad almost
upright and the back cover close to the paper. Both cover edges support it
directly on the desk, with no separate wire stand. A modest envelope
mark sits below the Figtree Contact title. The rigid front cover turns over the
binding before eight separate paper leaves bend and turn in sequence, revealing
the contact page. Five of those pages hang loosely between the covers, with
slightly varied angles and curled edges. All eight finish turning within the
existing animation duration. Cover lettering and camera framing account for
the narrower dimensions.
The notebook uses local geometry and canvas textures, with no added model,
image or font download. Camera alignment follows its stationary inner page.
The gallery card reserves intrinsic space for its Open gallery button, allowing
the mosaic to shrink on narrower cards. Photo borders and focus outlines use olive.
Video posters in hidden sections also wait until close to the viewport, removing
another 612,941 bytes of initial image requests without changing the posters.
It adds an HTML/CSS loading ring,
and replaces the eight arm STL requests with one indexed GLB with normals baked
offline. Every original triangle position is preserved. The original kinematic
planner is run offline, and its complete paths are shipped as JSON. The label
font request no longer delays model requests. Plaque lettering is printed directly
on the 3D faces in title case, with normal letter proportions and higher contrast.
The plaques are 24% wider and sit at equal 30-degree intervals on a quarter-circle.
The offline pickup paths use those same new centres. The phone camera is a little
closer. On narrower scenes, matching compact buttons contain 14–15 px olive labels.
The buttons use the same Figtree sans-serif as the rest of the site, with small
arrow icons, lightly raised surfaces and visible hover and press feedback.
The first two desktop leaders meet the projected left edges horizontally.
Lower routes run underneath the plaques and turn upward at the target, matching
the supplied sketch. Phone routes also use this single-bend pattern.
There are no diagonal or curved connector segments.
The leaders use the resting faces, so hover motion does not disturb alignment.
The controls form one aligned column, with identical widths and even spacing.
The arc is shifted slightly to make room for the boxes and their connectors.
Buttons have a defined border and background, with visible hover, pressed and
keyboard focus states. Text contrast exceeds 6:1. Mobile scenes reserve 64 extra
pixels below the canvas for the controls, keeping them clear of the objects.
The guide hides while the arm presents a page, and it adds no animation loop or
new font request. Wide scenes keep the physical lettering alone.
The four plaque textures use less than one quarter of their previous pixel allocation,
and system-font labels no longer need a second redraw when web fonts arrive.

The mobile reader header is two rows (90 CSS pixels in testing), with section
tabs above Return to desk, Résumé, LinkedIn and Contact. Return to desk and
Escape use the `#desk` destination, bringing the arm into view on phones.
Normal first visits still start at the introduction. The portrait gallery and
all project content are preserved. No changes are committed or published.

Rebuild from the repository root:

```
python experiments/mobile-loading/build-arm.py
node experiments/mobile-loading/build-preview.mjs
node experiments/mobile-loading/validate.mjs
```

The generated `js/preview-fast-*.js` files and preview
HTML are isolated copies. Regenerate them after source changes. Do not replace
production files with these copies without reviewing the changes.

To see the loading UI under an artificial slow asset response:

```
python experiments/mobile-loading/preview-server.py --port 8146 --delay 15
```

This is a loading-state test, not a phone performance benchmark. Asset byte sizes
are recorded in `arm-report.json`; they are not measured network transfer sizes.
The other CAD assets and retained procedural props remain unchanged, so
further geometry and draw-call optimization remains possible. The browser still
loads the complete desk before revealing it; the ring makes that wait explicit.
