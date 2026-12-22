# Image provenance

The campaign art and demo portraits were created with the built-in image generator from text descriptions of fictional adults. They are illustrative assets, not testimonials, verified creators or a source of user identity. No account photos, personal records or source code were supplied to the generator.

The campaign crops are `public/editorial/film.webp`, `public/editorial/fashion.webp` and `public/editorial/beauty.webp`. They also support the illustrated tour. The 37 local portrait JPEGs in `../backend/scripts/demo-media/` come from the generated artwork. The [inventory](../backend/scripts/demo-portraits.sha256.json) records filenames and SHA-256 digests. Use these only for fictional data. They are never a fallback for live marketplace cards.

## Home hero reels

`public/hero/reels.mp4` and `public/hero/reels.webp` are one 5 x 2 sheet of ten product clips, supplied with the hero design brief on 2026-12-22 and re-encoded to 1280 x 720. Confirm the usage rights with whoever supplied the brief before a public launch. `src/components/ReelRow.tsx` crops one tile per card, so a replacement must keep the same 5 x 2 layout. The handwritten notes use Caveat (SIL OFL, `public/fonts/OFL-Caveat.txt`).

## Campaign prompt

Use case: photorealistic-natural. A landscape 2:1 photographic triptych for a contemporary Indian creator campaign. A SINGLE contact sheet composed of EXACTLY THREE edge-to-edge equal-width vertical photographs, each a 2:3 portrait. Hard straight divisions at 1/3 and 2/3. No gaps, no padding, no text, no graphics, no borders or logos anywhere. Three DIFFERENT fictional adult Indian creative professionals, vivid directional sunlight, tactile skin and film texture. Effortlessly cool, spontaneous, like a high-end youth culture editorial. Each eye line at 35% from top, each head and torso centered within their own column, modest headroom, medium close-ups from the waist. LEFT: a stylish Indian man aged 27 with a tidy dark beard, wavy hair and black tee holding a professional black mirrorless filmmaking camera and lens in his hands at chest height, looking to viewer's right and smiling, on a sunny rooftop with a rich cyan-blue sky. CENTER: the star portrait of an Indian fashion creator aged 25, joyful radiant open smile looking toward the viewer, a little wind in her long dark wavy hair, chunky gold hoop earrings, vibrant tangerine-orange oversized jacket over white ribbed top, framed against a plain bright golden yellow sunlit stucco wall with diagonal shadow. RIGHT: A distinct stylish young Indian woman aged 27 with deep brown skin and a high messy bun, narrow dark fashion sunglasses, an oversized hot pink jacket, white top, glancing back over her shoulder to viewer's left smiling against a pink-peach wall with soft palm shadows. Each panel is an independent natural lifestyle photo, distinct blue/yellow/pink backgrounds. No famous people. No text.

## Portrait prompt

Use case: photorealistic-natural. Create a precise square contact sheet of 36 distinct square professional headshots of thirty-six DIFFERENT fictional adult Indian creators based in India, ages 24 to 36. Strict regular SIX columns by SIX rows grid. Each row alternates WOMAN, MAN, WOMAN, MAN, WOMAN, MAN in that exact order. No space, no padding, no gutters, no lettering, no overlays, no watermarks, flush edge-to-edge equal squares. Each face is centred inside its own square, natural candid head and shoulders poses. A mix of Indian skin tones and features across regions including South and Northeast India, diverse hairstyles from short curls to straight hair and long braids, some beards, glasses, earrings and modern casual and Indian styles. Spontaneous, friendly, creative people. Varied colourful out-of-focus real backgrounds with natural daylight, contemporary lifestyle photography, realistic texture, detail and colour. Do not duplicate faces. No celebrities. No text of any kind.

## About page
`public/about/` holds files from the previous website (`../website/public/images`), cropped, resized and converted to WebP: three app screens with example profiles, the founder's photo and the DPIIT #startupindia logo. The people, ratings and follower counts in the app screens are design samples.

## Logo
The brand owner's originals are in `brand-src/`: the wordmark, the flat mark and the gradient mark, all on white. They are not published. The files the website uses were traced from them, cropped to the drawing, with no background:
- `public/brand/logo.svg` and `logo-dark.svg`: mark and name, for the light and the dark theme. Same shapes, only the `fill` differs.
- `public/brand/logo-mark.svg`: the gradient mark alone (phone demo, download page).
- `public/brand/logo-mark.png`: 512 px on white, for search engines. `app-icon.png` and `public/favicon.ico`: white mark on green.
- `public/brand/og-image.jpg`: the 1200x630 picture shown when a link is shared.
- `tools/mascot/logo-light.png` and `logo-green.png` (rabbit, laptop, sleigh) and `video-src/logo/` (tour film): cut-outs for the renders. Render again after changing them.

## Mascot
The CollabSkool rabbit is an original 3D character modelled in code for this website: `tools/mascot/rabbit.py`. No image generator, stock model or third-party character was used. `public/mascot/<pose>.webp` are transparent renders shared by both themes, and `look.webp` is a sheet of 13 frames of the head turning.
To render a pose again or add one, install Blender's Python module in a Python 3.11 environment (`pip install "bpy==4.5.18"`) and run `python tools/mascot/rabbit.py wave wave.png 760 110`. Then convert the PNG to WebP and list its size in `src/components/Mascot.tsx`. Shared modelling helpers are in `tools/mascot/kit.py`.

## Christmas theme
Code: `src/christmas/`. It switches itself on from 1 December to 6 January by the visitor's clock; preview any day with `?xmas=on` or `?xmas=off`. To remove it, delete that folder, `public/christmas/`, `public/mascot/christmas/` and the `XMAS` lines in `main.tsx`, `App.tsx` and `Mascot.tsx`.
Santa, the sleigh and the reindeer are original models: `tools/mascot/santa.py`. `public/christmas/deer.webp` and `rudolph.webp` hold 8 gallop frames each (`santa.py deer out.png 300 90 <frame/8>`). `public/mascot/christmas/` is the normal rabbit rendered with the last argument set to 1 (`rabbit.py wave wave.png 760 110 1 0 1`), which adds the hat and the snow.
The bells are synthesised in the browser (`bells.ts`); no recording is used. The tune is the chorus of "Jingle Bells" (James Pierpont, 1857), which is in the public domain.
