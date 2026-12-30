# WearNext student meshes

Four high-density GLBs are generated from the WearNext studio plate in public/assets/school-fit.png. Each contains 649,224 triangles, six UV-mapped surfaces, a 1024 × 1024 embedded colour texture and an 11-bone skeleton with blended weights. These examples retain the reference outfits.

School Uniforms opens directly on a fitted version of the photo mesh. The live garment geometry supports outfit changes, colour, placement and cut editing. Select Download GLB to export the current dressed figure. Motion uses low-amplitude procedural joint rotations in the viewer. The garment layers are static, and the downloadable files do not include animation clips. Shadows are generated in Three.js.

Geometry is estimated from single-view silhouettes and local image contrast. The reverse side uses inferred texture samples. This is not calibrated multi-view photogrammetry. No real measurements, unlit albedo or measured depth maps are supplied. Dense meshes may be slower on mobile devices.
