# WearNext student meshes

These are editable uniform examples exported from the same Three.js garment code as the school viewer. Each GLB includes an 11-joint rig and a 1024 × 1024 character texture. The viewer supplies subtle procedural motion and shadow maps. Clothing is static and there are no baked animation clips.

| Model | Sample uniform | Triangles |
| --- | --- | ---: |
| Junior boy | Polo and shorts | 840,344 |
| Junior girl | Sports collar and skirt | 859,576 |
| Senior girl | Chudidhar with dupatta | 881,560 |
| Senior boy | Button shirt and trousers | 848,544 |

The geometry uses MakeHuman MPFB base topology, Blender subdivision, fitted hair, and procedural garment panels. Face colours are projected from the studio reference in public/assets/school-fit.png. Side and rear details are estimated. The figures are illustrative, with no calibrated multi-view scan or verified body measurements.

The web viewer loads compressed body parts under public/assets/students and builds the clothing separately. The larger GLBs are standalone examples. See [the build instructions](../../tools/students/README.md).
