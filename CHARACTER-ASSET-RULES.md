# Character Asset Rules

## Target visual direction
- High-quality stylized 3D anime/fantasy game-character look, matching the user's CGTrader screenshots as a style reference.
- Full-body model, clean silhouette, expressive face, detailed hair, layered clothing, footwear and accessories.
- T-pose or A-pose for import; neutral facial expression for rigging.
- Prefer GLB/GLTF for web preview; keep source BLEND and exchange FBX when needed.
- Use PBR materials and packed textures where practical.

## Character identity lock
Each character must have a permanent UUID and a versioned identity record:
- face proportions, eye shape/color, hair, body proportions, skin/material palette
- outfit base design and approved variants
- rig definition, facial blendshapes, voice profile reference (if licensed)
- animation compatibility and asset hashes

Agents may animate or pose a character but may not silently replace its base mesh, face, outfit identity or rig. Protected edits require human approval and create a new version.

## Asset manifest example
`public/assets/characters/manifest.json`:
```json
[
  {
    "id": "mama-char-001",
    "name": "Ayla",
    "model": "/assets/characters/ayla.glb",
    "format": "glb",
    "style": "stylized-3d-anime",
    "license": {
      "status": "verified",
      "sourceUrl": "https://example.com/asset-page",
      "licenseName": "Exact license name",
      "commercialUse": false,
      "redistribution": false,
      "proofNote": "Keep a copy of the license terms"
    },
    "identityLocked": true,
    "version": 1
  }
]
```

Never mark a license verified without checking the exact asset page and license terms. Do not redistribute downloaded models unless the license explicitly allows it. Keep source attribution where required. Prefer original commissioned or self-created characters for the permanent core cast.
