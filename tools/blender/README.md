# Characters from Blender (a test)

Blender runs here as a Python module, without a window. It is free, and what is made with it belongs to whoever made it.

```bash
python3.11 -m venv venv && venv/bin/pip install bpy==4.5.13
SLIM=.42 OUT=m_ venv/bin/python tools/blender/leonidas.py
```

- `kit.py`: limbs, rounded bodies, cut-outs, cloth, and `bake`, which paints soft shadows, worn edges and highlights into the colors.
- `leonidas.py`: the test character. It writes the same three pieces `man()` in `gfx3d.js` puts together (`u` upper body, `w` weapon arm, `l` leg), so all animations keep working.
- `SLIM` is how much of the detail stays. `.42` gives about 6,500 triangles for the whole figure, `.17` about 3,450, as many as the one in the game now.
- The game does not load these files yet.
