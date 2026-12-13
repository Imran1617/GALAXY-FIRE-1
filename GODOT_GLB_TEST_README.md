# GALAXY FIRE 1 — Godot GLB compatibility test

This is an isolated, temporary compatibility test on branch `gf1-godot-glb-compatibility-test`.

- It reuses the existing `assets/galaxy_fire_operative_rigged_001.glb` file.
- It does not create or replace any character model.
- It does not modify the production Unity repository.
- It does not change the default branch of this repository.
- The test loads the GLB, instantiates it in a simple 3D scene, and prints any embedded AnimationPlayer clips.

## Open on the Android Godot Editor

1. Download the ZIP for branch `gf1-godot-glb-compatibility-test`.
2. Extract it to a normal folder in device storage.
3. In Godot Project Manager, choose **Import**, then select the extracted folder containing `project.godot`.
4. Open the project and allow the first asset import to finish.
5. Run the project. Check whether the soldier appears and whether any animation starts.

Use the Compatibility renderer for this small Android test. Godot's Android editor has no C#/Mono support, so this test is deliberately GDScript-only. This does not convert the Unity game or prove that all Unity gameplay/networking systems can be ported.

The production Unity project and its default branch remain unchanged.
