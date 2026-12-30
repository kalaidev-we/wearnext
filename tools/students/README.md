# Rebuild the uniform figures

Run from the repository root. The committed runtime assets work without Blender. Offline generation was tested in Blender 5.3 with its bundled NumPy. Create a local .work folder and place these checkouts in it.

* .work/mpfb — [MakeHuman MPFB](https://github.com/makehumancommunity/mpfb2/tree/33c2ef9af463d4e3c245026dfb5e27902584102c), CC0 base.obj and macrodetails targets under src/mpfb/data
* .work/mcp — [Blender MCP](https://github.com/ahujasid/blender-mcp/tree/b4b723bbe1f26c3c24ac14802c31eabddc50b0d9), addon.py invoked directly inside Blender without opening a network listener

Use an isolated install of the canvas dependency for offline export.

~~~sh
npm ci
npm install --prefix tools/students --no-save --package-lock=false @napi-rs/canvas
blender -b --factory-startup --python-exit-code 1 -P tools/students/run.py
node tools/students/pack.mjs
node tools/students/export.cjs
blender -b --factory-startup --python-exit-code 1 -P tools/students/preview.py
~~~

The sculpt step emits little-endian part records into .work. The packer reorders triangles, quantizes coordinates at 6000 units per scene unit and compresses the buffers with [meshoptimizer](https://github.com/zeux/meshoptimizer). The export step checks finite geometry, normalized skin weights, joint count and procedural head movement. The last command renders .work/front.png and .work/angle.png in Cycles.

The shoe sole uses the box distance function from [Voxel Tools](https://github.com/Zylann/godot_voxel/tree/6e520932e288a6e255eca977fb2a580351f0acf3). The fabric generator adapts the weave pattern from [Material Maker](https://github.com/RodZill4/material-maker/tree/bc8ed144edba4229d50913ad485664b7bc40b6af). Both are local math adaptations with MIT notices alongside this file.
