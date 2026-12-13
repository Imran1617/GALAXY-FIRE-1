extends Node3D

const SOLDIER_GLB: String = "res://assets/galaxy_fire_operative_rigged_001.glb"

func _ready() -> void:
	print("GF1_TEST: Godot runtime started.")
	_add_environment()

	if not ResourceLoader.exists(SOLDIER_GLB):
		push_error("GF1_TEST: Existing soldier GLB is missing: " + SOLDIER_GLB)
		return

	var packed_scene := load(SOLDIER_GLB) as PackedScene
	if packed_scene == null:
		push_error("GF1_TEST: Godot could not import the soldier GLB as a PackedScene.")
		return

	var soldier := packed_scene.instantiate()
	soldier.name = "ExistingGF1Soldier"
	add_child(soldier)
	print("GF1_TEST: Existing soldier GLB instantiated successfully.")

	var animation_players := soldier.find_children("*", "AnimationPlayer", true, false)
	var found_animation := false
	for player in animation_players:
		for animation_name in player.get_animation_list():
			print("GF1_TEST: Animation found: ", animation_name)
			if not found_animation:
				player.play(animation_name)
				found_animation = true

	if not found_animation:
		print("GF1_TEST: No embedded AnimationPlayer clips detected; model import still succeeded.")

func _add_environment() -> void:
	var camera := Camera3D.new()
	camera.position = Vector3(0.0, 1.6, 4.5)
	camera.look_at(Vector3(0.0, 1.0, 0.0), Vector3.UP)
	camera.current = true
	add_child(camera)

	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-35.0, -25.0, 0.0)
	light.light_energy = 1.4
	add_child(light)

	var world := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.sky = Sky.new()
	environment.sky.sky_material = ProceduralSkyMaterial.new()
	world.environment = environment
	add_child(world)

	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(12.0, 12.0)
	floor_mesh.mesh = plane
	floor_mesh.position.y = -0.05
	var material := StandardMaterial3D.new()
	material.albedo_color = Color(0.12, 0.15, 0.18)
	floor_mesh.material_override = material
	add_child(floor_mesh)
