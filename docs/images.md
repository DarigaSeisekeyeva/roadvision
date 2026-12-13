# Demo image provenance

All four assets were created for this project using the built-in OpenAI ImageGen tool. They are synthetic photos of fictional roads and are included as local JPEGs. No third-party stock photographs or external image calls are used. The inspection examples are educational fixtures. Their normalized boxes were manually checked against the visible pavement defects.

| File | Use |
| --- | --- |
| [hero.jpg](../public/images/hero.jpg) | Dashboard and sign-in background |
| [pothole.jpg](../public/images/pothole.jpg) | Pothole and longitudinal crack fixture |
| [cracks.jpg](../public/images/cracks.jpg) | Alligator and transverse crack fixture |
| [clear.jpg](../public/images/clear.jpg) | Zero-defect fixture |

## Generation prompts

**Hero**

> Use case photorealistic-natural. Wide landscape photographic header for a sophisticated road inspection web dashboard, shows a dramatic overhead drone view of a single two-lane dark slate asphalt road curving in a broad sweeping S through dense dark evergreen forest. Top down road composition mostly on RIGHT half, left half forest almost black deep ink navy for overlaid UI text added later. Road edges clean, thin dashed cream center line, a touch of daytime blue haze, subdued deep blue and natural pine green palette. Premium real photographic texture, cinematic but realistic. No cars, no signs, no text, no boxes, no graphics. Wide horizontal 3:2 or wider.

**Pothole**

> Use case photorealistic-natural. A road inspection dataset image, forensic photorealistic near-overhead photograph of gray asphalt, with one clearly defined medium ragged irregular oval pothole just right and below center, approximate extent x 42–68%, y 40–67%. Include one visible longitudinal fissure along the left third in upper half. Fine aggregate on pavement, late morning diffuse light, a partial faded white lane marking along the far right edge. Natural slate cool gray palette. Wide landscape frame 3:2. No text, labels, graphics, vehicles, people.

**Cracks**

> Use case photorealistic-natural. Landscape near overhead road inspection dataset photograph of dark gray asphalt lane, unmistakable alligator cracking forming a large close-meshed network around the center, with a smaller horizontal transverse crack across the top third. Faint mustard yellow shoulder line along the left edge and gravel outside it. Diffuse daylight, realistic fine asphalt aggregate, clean professional close framing, horizontal 3:2. No text, graphics, annotations, cars, people.

**Clear**

> Use case photorealistic-natural. Wide close inspection dataset image of intact smooth dark blue gray asphalt with subtle aggregate texture, photo taken looking straight down, edge of a dashed white lane marking visible on right side. No cracks, holes, damage, vehicles, text, overlays or graphics. Soft overcast daylight and authentic road material. Horizontal 3:2.
