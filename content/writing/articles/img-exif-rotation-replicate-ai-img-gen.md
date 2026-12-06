---
title: "Fix 90° Rotated Phone Photos in Replicate AI Image Editing (EXIF Orientation)"
date: "2025-10-15"
lastModified: "2026-12-04"
excerpt: "Phone photos come back rotated 90 degrees from Replicate image-editing models like Seedream and Qwen because they ignore JPEG EXIF Orientation metadata. Bake the rotation into the pixels with Pillow exif_transpose(), Sharp .rotate(), or ImageMagick before uploading."
published: true
tags: ["replicate", "qwen", "seedream", "image-editing", "exif", "debugging"]
---

**Phone photos come back rotated 90 degrees from Replicate image-editing models (`bytedance/seedream-4`, `qwen/qwen-image-edit-plus`) because those models ignore JPEG EXIF `Orientation` metadata and read the raw sideways pixels.** To fix it permanently, apply the EXIF rotation to the actual pixels and clear the orientation tag before uploading: use Pillow's `ImageOps.exif_transpose(img)` in Python, `sharp(input).rotate()` in Node.js, or convert the upload to PNG.

## Quick fix before sending images to Replicate

**Python (Pillow):**

```python
from PIL import Image, ImageOps

with Image.open("input.jpg") as img:
    img = ImageOps.exif_transpose(img)
    img.save("input_fixed.jpg")
```

**Node.js (Sharp):**

```ts
import sharp from "sharp";

await sharp("input.jpg")
  .rotate() // reads EXIF Orientation and rotates pixels automatically
  .jpeg({ quality: 95 })
  .toFile("input_fixed.jpg");
```

**CLI (ImageMagick):**

```bash
magick input.jpg -auto-orient -strip output.jpg
```

Each of these bakes the EXIF orientation into the pixel grid and removes the orientation flag so both browsers and Replicate models see the same upright image.

---

## How I ran into this on demo day

My university hosted **Club Fair**, and I built three small apps to demo at our booth.
One of them was simple but fun:

Someone takes a photo → it instantly appears on the dashboard → the operator types a prompt → that image and prompt go to the **Replicate API** → the **`bytedance/seedream-4`** or **`qwen/qwen-image-edit-plus`** model edits the image → and the result pops up live in a bento styled way on the big TV screen.

Everything worked perfectly during my tests.
Until demo day.

### The 90° surprise

A new photo came in, from a different device, and suddenly every generated image on the TV was rotated 90 degrees.
Portraits turned sideways. Landscapes stood on their heads. My booth looked like a modern art installation.

I tried everything: changing the resolution, uploading new photos, even restarting the whole pipeline.
Nothing helped.
And the strangest part? It had worked fine before with both iOS and Android devices.

![Comparison showing rotated AI-generated image output when EXIF orientation metadata is not stripped before sending to Replicate](/posts/img-exif-rotation-replicate-ai-img-gen/img-1.webp)

---

## Why it happens: EXIF Orientation metadata

The issue wasn't Replicate's fault at all, it was **EXIF metadata**.

Most JPEG photos (especially those taken on phones) include hidden EXIF data.
One of those fields is called `Orientation`, and it tells image viewers, *"Hey, this photo is actually sideways, please rotate it when displaying."*

When an image viewer displays a photo, it quietly reads the EXIF data and rotates it for you.
Image models like `qwen/qwen-image-edit-plus` or `bytedance/seedream-4` usually **ignore** this metadata. They only see the raw pixels (which are physically sideways), edit them faithfully, and return a sideways image.
Meanwhile, humans only see the corrected preview phones show, until the model exposes the raw orientation.

Applying `ImageOps.exif_transpose(img)` (or `sharp().rotate()` in Node.js) reads the orientation tag, physically rotates the pixels, and clears the EXIF tag. Now the image is stored in its upright orientation, and both you and the model see the same pixels.

---

### Bonus tip: PNG uploads

If you always upload **PNG** instead of raw camera **JPEG**, this problem disappears in most browser-to-API pipelines. Converting to PNG after reading the image upright avoids relying on JPEG EXIF orientation tags downstream.

---

## Closing thought

Debugging image pipelines teaches a strange kind of humility.
Sometimes the most confusing bug in an AI image workflow isn't the model or the API: it's a tiny invisible EXIF tag hiding in your photo saying, *"Rotate me, please."*
