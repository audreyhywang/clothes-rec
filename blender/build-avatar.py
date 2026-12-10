"""
Builds a rigged, continuous humanoid base mesh for the body-shape viewer.

Run headless:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
    --python blender/build-avatar.py

Technique: a single-vertex "stick figure" skeleton with per-vertex Skin
Modifier radii (matching the same bust/waist/hip/shoulder/limb proportions
the web app already computes), subdivided for smooth shading, joined with a
head sphere, then skinned to an Armature with the same joint layout. The
website loads the exported GLB and scales bones at runtime per the user's
measurements — this script only authors the neutral/default-proportioned
base asset, once.

Units: meters, Z-up (Blender convention); glTF export converts to Y-up.
"""

import bpy
import bmesh
import math

# ---- Default/neutral proportions (same landmark math as src/components/avatar/body-geometry.ts) ----

HEIGHT_M = 1.65


def circumference_to_radius(cm):
    return cm / (2 * math.pi) / 100


BUST_R = circumference_to_radius(88)
WAIST_R = circumference_to_radius(70)
HIP_R = circumference_to_radius(94)
SHOULDER_HALF_WIDTH = 0.38 / 2

ANKLE_Y = HEIGHT_M * 0.04
KNEE_Y = HEIGHT_M * 0.285
CROTCH_Y = HEIGHT_M * 0.475
HIP_Y = CROTCH_Y + HEIGHT_M * 0.055
WAIST_Y = HEIGHT_M * 0.62
BUST_Y = HEIGHT_M * 0.73
SHOULDER_Y = HEIGHT_M * 0.8
NECK_BASE_Y = SHOULDER_Y + HEIGHT_M * 0.05
CHIN_Y = NECK_BASE_Y + HEIGHT_M * 0.018

HEAD_HEIGHT = HEIGHT_M / 7.5
HEAD_RADIUS = HEAD_HEIGHT * 0.42
NECK_RADIUS = HEAD_RADIUS * 0.42
CHEST_TOP_R = BUST_R * 0.74

THIGH_TOP_R = HIP_R * 0.34
KNEE_R = THIGH_TOP_R * 0.72
CALF_TOP_R = KNEE_R * 1.1
ANKLE_R = CALF_TOP_R * 0.58
ARM_TOP_R = max(BUST_R * 0.19, HEIGHT_M * 0.03)
FOREARM_TOP_R = ARM_TOP_R * 0.82
WRIST_R = FOREARM_TOP_R * 0.72

ELBOW_Y = SHOULDER_Y - HEIGHT_M * 0.17
WRIST_Y = SHOULDER_Y - HEIGHT_M * 0.33
# Wider than a strict anatomical hip-offset would suggest: the Skin
# Modifier's implicit surface fuses nearby branches into one blobby mass,
# so the two legs need real separation to read as two distinct limbs.
LEG_OFFSET_X = HIP_R * 0.46 * 1.6
CROTCH_PINCH_Y = CROTCH_Y - (HIP_Y - CROTCH_Y) * 0.4

OUT_PATH = "/Users/audreywang/projects/clothes_rec/public/models/avatar-base.glb"
RENDER_DIR = "/private/tmp/claude-501/-Users-audreywang/d4f2f2f4-4a94-410a-8487-f9a5cded6d8a/scratchpad/blender_test/"


def P(x, z):
    """Point at (x, 0, z) — Blender Z-up, figure faces +Y."""
    return (x, 0.0, z)


def catmull_rom_smooth(points, segments_per_span=6):
    """Smooths a polyline of (x, z) control points into a denser curve, so
    the torso's profile transitions (waist -> bust -> shoulder, etc.) read
    as flowing curves instead of visible straight-line facets."""

    def catmull_rom_point(p0, p1, p2, p3, t):
        t2, t3 = t * t, t * t * t
        x = 0.5 * (
            2 * p1[0] + (-p0[0] + p2[0]) * t
            + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
            + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
        )
        z = 0.5 * (
            2 * p1[1] + (-p0[1] + p2[1]) * t
            + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
            + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
        )
        return (x, z)

    padded = [points[0]] + list(points) + [points[-1]]
    out = [points[0]]
    for i in range(len(points) - 1):
        p0, p1, p2, p3 = padded[i], padded[i + 1], padded[i + 2], padded[i + 3]
        for step in range(1, segments_per_span + 1):
            t = step / segments_per_span
            out.append(catmull_rom_point(p0, p1, p2, p3, t))
    return out


def build_skin_object(name, verts_spec, edges_spec, root_keys=()):
    """Builds ONE Skin+Subsurf mesh object from {key: (x, z, radius)} verts
    and (key, key) edges, with modifiers APPLIED immediately. Each limb is
    built as its own object so Subsurf never has to smooth across an
    intersection with another piece — tested: subsurf-ing two overlapping
    skin shells together silently erases the smaller one instead of
    blending them, even though the raw (unsmoothed) skin output is fine."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    bmverts = {key: bm.verts.new(P(x, z)) for key, (x, z, radius) in verts_spec.items()}
    for a, b in edges_spec:
        bm.edges.new((bmverts[a], bmverts[b]))
    vert_indices = {key: v.index for key, v in bmverts.items()}
    bm.to_mesh(mesh)
    bm.free()

    skin_mod = obj.modifiers.new("Skin", type='SKIN')
    skin_mod.use_smooth_shade = True
    if len(mesh.skin_vertices) == 0:
        mesh.skin_vertices.new()
    skin_layer = mesh.skin_vertices[0].data
    for key, idx in vert_indices.items():
        radius = verts_spec[key][2]
        skin_layer[idx].radius = (radius, radius)
        if key in root_keys:
            skin_layer[idx].use_root = True

    subsurf_mod = obj.modifiers.new("Subsurf", type='SUBSURF')
    subsurf_mod.levels = 2
    subsurf_mod.render_levels = 2

    apply_modifiers(obj)
    return obj


def build_torso():
    """Smooth solid-of-revolution torso (hip to neck base) via bmesh spin —
    no Skin Modifier. A torso-only revolve is simple and well-behaved; all
    of the Skin Modifier's broken geometry above was specifically at branch
    points (4-way shoulder junction) or dead-end caps (flat rectangular
    "lid" at the neck end even with a root marked) — a plain revolve with
    no branches and no modifier-generated caps sidesteps both bugs."""
    mesh = bpy.data.meshes.new("Torso")
    obj = bpy.data.objects.new("Torso", mesh)
    bpy.context.collection.objects.link(obj)

    control_points = [
        (HIP_R, HIP_Y),
        (WAIST_R, WAIST_Y),
        (BUST_R, BUST_Y),
        (CHEST_TOP_R, SHOULDER_Y),
        (NECK_RADIUS * 1.3, NECK_BASE_Y),
    ]
    profile = catmull_rom_smooth(control_points, segments_per_span=6)

    bm = bmesh.new()
    verts = [bm.verts.new((r, 0.0, z)) for r, z in profile]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]

    result = bmesh.ops.spin(
        bm, geom=verts + edges, axis=(0, 0, 1), cent=(0, 0, 0),
        angle=math.radians(360), steps=32, use_duplicate=False,
    )

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()
    return obj


def build_legs():
    parts = []
    for side, sx in (("R", 1), ("L", -1)):
        x = sx * LEG_OFFSET_X
        parts += [
            _sphere_at(x, CROTCH_Y, THIGH_TOP_R * 1.08, f"HipJoint_{side}"),
            _cylinder_between(CROTCH_Y, KNEE_Y, THIGH_TOP_R, KNEE_R, x, f"Thigh_{side}"),
            _sphere_at(x, KNEE_Y, KNEE_R * 1.05, f"KneeJoint_{side}"),
            _cylinder_between(KNEE_Y, ANKLE_Y, CALF_TOP_R, ANKLE_R, x, f"Calf_{side}"),
            _sphere_at(x, ANKLE_Y, ANKLE_R * 1.1, f"AnkleCap_{side}"),
        ]
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    legs = parts[0]
    legs.name = "Legs"
    return legs


def _cylinder_between(z_top, z_bottom, r_top, r_bottom, x, name):
    """Explicit tapered-cylinder primitive, not Skin Modifier — after several
    rounds of the implicit skin surface producing broken/wing-shaped geometry
    specifically for the long near-vertical arm chain (overlapping the hip
    silhouette lower down confuses it further), plain primitives are more
    predictable for this limb. Legs/torso keep the Skin Modifier since those
    came out smooth and clean."""
    height = z_top - z_bottom
    # Default cone axis is already Z (vertical) — no rotation needed; a
    # stray 90°-around-X rotation here previously pointed limbs along the
    # depth (Y) axis instead, which is what the "bowtie" artifact was.
    bpy.ops.mesh.primitive_cone_add(
        radius1=r_bottom, radius2=r_top, depth=height, vertices=16,
        location=(x, 0, (z_top + z_bottom) / 2),
    )
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    return obj


def _sphere_at(x, z, radius, name):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=16, ring_count=10, location=(x, 0, z))
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    return obj


def build_arm(side, sx):
    x = sx * SHOULDER_HALF_WIDTH
    parts = [
        _sphere_at(x, SHOULDER_Y, ARM_TOP_R * 1.2, f"ShoulderJoint_{side}"),
        _cylinder_between(SHOULDER_Y, ELBOW_Y, ARM_TOP_R, ARM_TOP_R * 0.86, x, f"UpperArm_{side}"),
        _sphere_at(x, ELBOW_Y, FOREARM_TOP_R * 1.05, f"ElbowJoint_{side}"),
        _cylinder_between(ELBOW_Y, WRIST_Y, FOREARM_TOP_R, WRIST_R, x, f"ForeArm_{side}"),
        _sphere_at(x, WRIST_Y, WRIST_R * 1.1, f"WristCap_{side}"),
    ]
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    arm = parts[0]
    arm.name = f"Arm_{side}"
    return arm


def build_head(parent_connection_z):
    bpy.ops.mesh.primitive_uv_sphere_add(
        radius=HEAD_RADIUS, segments=24, ring_count=16,
        location=(0, 0, CHIN_Y + HEAD_RADIUS * 0.95),
    )
    head = bpy.context.active_object
    head.name = "Head"
    bpy.ops.object.shade_smooth()
    return head


def apply_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def build_armature():
    bpy.ops.object.armature_add(enter_editmode=False, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "AvatarArmature"
    arm = arm_obj.data
    bpy.ops.object.mode_set(mode='EDIT')
    ebones = arm.edit_bones
    # Remove Blender's default bone
    ebones.remove(ebones[0])

    def add_bone(name, head, tail, parent=None, connect=False):
        b = ebones.new(name)
        b.head = head
        b.tail = tail
        if parent:
            b.parent = ebones[parent]
            b.use_connect = connect
        return b

    add_bone("Hips", P(0, CROTCH_Y), P(0, HIP_Y))
    add_bone("Spine", P(0, HIP_Y), P(0, WAIST_Y), "Hips", True)
    add_bone("Chest", P(0, WAIST_Y), P(0, BUST_Y), "Spine", True)
    add_bone("UpperChest", P(0, BUST_Y), P(0, SHOULDER_Y), "Chest", True)
    add_bone("Neck", P(0, SHOULDER_Y), P(0, NECK_BASE_Y), "UpperChest", True)
    add_bone("Head", P(0, NECK_BASE_Y), P(0, CHIN_Y + HEAD_RADIUS * 2), "Neck", True)

    for side, sx in (("R", 1), ("L", -1)):
        add_bone(f"Shoulder_{side}", P(0, SHOULDER_Y), P(sx * SHOULDER_HALF_WIDTH, SHOULDER_Y), "UpperChest")
        add_bone(f"UpperArm_{side}", P(sx * SHOULDER_HALF_WIDTH, SHOULDER_Y), P(sx * SHOULDER_HALF_WIDTH, ELBOW_Y), f"Shoulder_{side}", True)
        add_bone(f"ForeArm_{side}", P(sx * SHOULDER_HALF_WIDTH, ELBOW_Y), P(sx * SHOULDER_HALF_WIDTH, WRIST_Y), f"UpperArm_{side}", True)

        add_bone(f"UpperLeg_{side}", P(sx * LEG_OFFSET_X, CROTCH_Y), P(sx * LEG_OFFSET_X, KNEE_Y), "Hips")
        add_bone(f"LowerLeg_{side}", P(sx * LEG_OFFSET_X, KNEE_Y), P(sx * LEG_OFFSET_X, ANKLE_Y), f"UpperLeg_{side}", True)

    bpy.ops.object.mode_set(mode='OBJECT')
    return arm_obj


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    torso = build_torso()
    legs = build_legs()
    arm_r = build_arm("R", 1)
    arm_l = build_arm("L", -1)
    head = build_head(NECK_BASE_Y)

    bpy.ops.object.select_all(action='DESELECT')
    for obj in (torso, legs, arm_r, arm_l, head):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.join()
    body = torso
    body.name = "AvatarBody"

    armature = build_armature()

    bpy.ops.object.select_all(action='DESELECT')
    body.select_set(True)
    armature.select_set(True)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')

    # --- preview render --- (orthographic: avoids perspective/FOV guesswork)
    cam_center_z = HEIGHT_M * 0.5
    bpy.ops.object.camera_add(location=(0, -3.0, cam_center_z), rotation=(math.radians(90), 0, 0))
    cam = bpy.context.active_object
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = HEIGHT_M * 1.25
    bpy.context.scene.camera = cam

    bpy.ops.object.light_add(type='SUN', location=(2, -3, 3))
    bpy.context.object.data.energy = 4
    bpy.ops.object.light_add(type='SUN', location=(-2, -2, 2))
    bpy.context.object.data.energy = 2
    bpy.ops.object.light_add(type='SUN', location=(0, 3, 2))
    bpy.context.object.data.energy = 1.5

    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = 500
    scene.render.resolution_y = 800
    scene.render.film_transparent = False
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.92, 0.92, 0.92, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 1.0
    scene.world = world

    mat = bpy.data.materials.new("Clay")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.85, 0.80, 0.72, 1)
    bsdf.inputs["Roughness"].default_value = 0.9
    body.data.materials.append(mat)

    scene.render.filepath = RENDER_DIR + "avatar_front.png"
    bpy.ops.render.render(write_still=True)

    cam.location = (3.0, 0, cam_center_z)
    cam.rotation_euler = (math.radians(90), 0, math.radians(90))
    scene.render.filepath = RENDER_DIR + "avatar_side.png"
    bpy.ops.render.render(write_still=True)

    cam.location = (0, -3.0, cam_center_z)
    cam.rotation_euler = (math.radians(90), 0, 0)
    cam.data.ortho_scale = HEIGHT_M * 0.55
    cam_center_z_close = HEIGHT_M * 0.88
    cam.location = (0, -3.0, cam_center_z_close)
    scene.render.filepath = RENDER_DIR + "avatar_closeup_torso.png"
    bpy.ops.render.render(write_still=True)

    # --- export ---
    import os
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=OUT_PATH,
        export_format='GLB',
        use_selection=True,
        export_apply=False,
        export_yup=True,
    )
    print("DONE_OK", OUT_PATH)


main()
