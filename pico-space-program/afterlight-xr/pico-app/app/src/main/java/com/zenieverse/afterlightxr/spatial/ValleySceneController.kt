package com.zenieverse.afterlightxr.spatial

import com.pico.spatial.core.ecs.Entity
import com.pico.spatial.core.ecs.ModelComponent
import com.pico.spatial.core.ecs.TransformComponent
import com.pico.spatial.core.ecs.resource.PhysicallyBasedMaterial
import com.pico.spatial.core.math.Color4
import com.pico.spatial.core.math.EulerAngles
import com.pico.spatial.core.math.Vector3
import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.Settlement

/**
 * Spatial layout constants tuned for seated, comfortable viewing inside a PICO Spatial Stage.
 * Keeps all primary HUD and construction panels within 1.55m-2.55m with the 3D valley diorama
 * positioned cleanly behind and below the command panel (world Z in [-3.47m, -1.78m]).
 */
object ValleySpatialLayout {
    val VALLEY_ROOT_POSITION = Vector3(0f, 0.36f, -2.52f)
    val VALLEY_ROOT_SCALE = Vector3(0.90f, 0.90f, 0.90f)
    val HUD_POSITION = Vector3(0f, 1.58f, -1.78f)
    val COMMAND_PANEL_POSITION = Vector3(0f, 0.96f, -1.62f)
    val COMMAND_PANEL_TILT = EulerAngles(-12f, 0f, 0f)
    val SIDE_PANEL_LOG_POSITION = Vector3(1.12f, 1.24f, -1.65f)
    val SIDE_PANEL_LOG_TILT = EulerAngles(0f, -24f, 0f)
    val HORIZON_BACKDROP_POSITION = Vector3(0f, 1.48f, -2.55f)

    fun sitePosition(building: Building): Vector3 = when (building) {
        Building.SHELTER -> Vector3(-0.98f, 1.22f, -1.72f)
        Building.WATER_COLLECTOR -> Vector3(-0.98f, 0.84f, -1.68f)
        Building.FARM -> Vector3(1.12f, 0.84f, -1.64f)
    }

    fun siteTilt(building: Building): EulerAngles = when (building) {
        Building.SHELTER -> EulerAngles(0f, 22f, 0f)
        Building.WATER_COLLECTOR -> EulerAngles(-8f, 22f, 0f)
        Building.FARM -> EulerAngles(-8f, -22f, 0f)
    }
}

data class AtmosphereTint(
    val base: Color4,
    val emissive: Color4,
    val moodLabel: String,
    val description: String,
)

private fun RgbaColor.toColor4() = Color4(r, g, b, a)

object ValleyAtmospherePalette {
    fun ambientTint(s: Settlement): AtmosphereTint {
        val c = ValleyVisualMapper.atmosphereFor(s)
        return AtmosphereTint(
            base = c.terrainBase.toColor4(),
            emissive = c.terrainEmissive.toColor4(),
            moodLabel = c.moodLabel,
            description = c.description,
        )
    }
}

/**
 * Owns lifecycle-safe ECS anchor entities and the loaded `afterlight_valley.glb` hierarchy.
 * Uses only APIs verified against official PICO Spatial SDK 6.3.4 samples:
 * `Entity.load`, `addChild`, `findEntity`, `getChildren`, `enabled`, `TransformComponent`,
 * `ModelComponent`, `PhysicallyBasedMaterial` (`setBaseColor`/`setEmissiveColor`), `destroy`.
 */
class ValleySceneController {
    private var rootEntity: Entity? = null
    private var loadedModelRoot: Entity? = null
    private var terrainMeshEntities: List<Entity> = emptyList()
    private var waterMeshEntities: List<Entity> = emptyList()
    private val buildingNodes = mutableMapOf<Building, Entity>()
    private val anchorEntities = mutableListOf<Entity>()
    private var lastAppliedRevision: Int = -1

    var isDisposed: Boolean = false
        private set

    fun attachRoot(root: Entity) {
        if (isDisposed || rootEntity === root) return
        rootEntity = root
        root.components[TransformComponent::class.java]?.apply {
            setPosition(ValleySpatialLayout.VALLEY_ROOT_POSITION)
            setEulerAngles(EulerAngles(0f, 0f, 0f))
            setScaleVector(ValleySpatialLayout.VALLEY_ROOT_SCALE)
        }
    }

    /**
     * Attaches the asynchronously loaded valley glTF 2.0 hierarchy under [rootEntity],
     * resolves the five named settlement nodes via `findEntity`, and caches descendant
     * entities that hold [ModelComponent] so condition tinting never targets an empty root.
     */
    fun attachLoadedValleyModel(loadedModel: Entity) {
        val root = rootEntity
        if (isDisposed || root == null || !root.valid) {
            loadedModel.takeIf { it.valid }?.destroy()
            return
        }

        // Clean up any previously attached model before replacing.
        loadedModelRoot?.takeIf { it.valid }?.let { prev ->
            prev.removeFromParent()
            prev.destroy()
        }
        buildingNodes.clear()
        terrainMeshEntities = emptyList()
        waterMeshEntities = emptyList()

        root.addChild(loadedModel)
        loadedModelRoot = loadedModel

        loadedModel.findEntity(ValleyNodeNames.NODE_VALLEY_TERRAIN)?.let { node ->
            terrainMeshEntities = collectModelEntities(node)
        }
        loadedModel.findEntity(ValleyNodeNames.NODE_WATER)?.let { node ->
            waterMeshEntities = collectModelEntities(node)
        }
        loadedModel.findEntity(ValleyNodeNames.NODE_SITE_SHELTER)?.let {
            buildingNodes[Building.SHELTER] = it
        }
        loadedModel.findEntity(ValleyNodeNames.NODE_SITE_WATER)?.let {
            buildingNodes[Building.WATER_COLLECTOR] = it
        }
        loadedModel.findEntity(ValleyNodeNames.NODE_SITE_FARM)?.let {
            buildingNodes[Building.FARM] = it
        }
    }

    fun registerAnchor(entity: Entity, position: Vector3, eulerAngles: EulerAngles = EulerAngles(0f, 0f, 0f)) {
        if (isDisposed) return
        entity.components[TransformComponent::class.java]?.apply {
            setPosition(position)
            setEulerAngles(eulerAngles)
        }
        anchorEntities.add(entity)
    }

    fun sync(settlement: Settlement, recenterRevision: Int) {
        if (isDisposed) return
        if (recenterRevision != lastAppliedRevision) {
            lastAppliedRevision = recenterRevision
            rootEntity?.takeIf { it.valid }?.components?.get(TransformComponent::class.java)?.apply {
                setPosition(ValleySpatialLayout.VALLEY_ROOT_POSITION)
                setEulerAngles(EulerAngles(0f, 0f, 0f))
                setScaleVector(ValleySpatialLayout.VALLEY_ROOT_SCALE)
            }
        }

        val visual = ValleyVisualMapper.snapshot(settlement)

        // Authoritative building visibility and gentle upgrade scaling.
        Building.entries.forEach { building ->
            val node = buildingNodes[building] ?: return@forEach
            if (!node.valid) return@forEach
            val nodeState = visual.stateFor(building)
            node.enabled = nodeState.visible
            if (nodeState.visible) {
                node.components[TransformComponent::class.java]?.apply {
                    setScaleVector(Vector3(nodeState.scaleFactor, nodeState.scaleFactor, nodeState.scaleFactor))
                }
            }
        }

        // Dynamic atmosphere tinting targeting actual descendant ModelComponent materials.
        val terrainBase = visual.atmosphere.terrainBase.toColor4()
        val terrainEmissive = visual.atmosphere.terrainEmissive.toColor4()
        applyMaterialTint(terrainMeshEntities, terrainBase, terrainEmissive)

        val waterBase = visual.atmosphere.waterBase.toColor4()
        val waterEmissive = visual.atmosphere.waterEmissive.toColor4()
        applyMaterialTint(waterMeshEntities, waterBase, waterEmissive)
    }

    private fun collectModelEntities(start: Entity): List<Entity> {
        val result = mutableListOf<Entity>()
        val stack = ArrayDeque<Entity>()
        val visited = mutableSetOf<Entity>()
        stack.add(start)
        while (stack.isNotEmpty() && visited.size < 256) {
            val current = stack.removeLast()
            if (!current.valid || !visited.add(current)) continue
            if (current.components[ModelComponent::class.java] != null) {
                result.add(current)
            }
            current.getChildren().forEach { child ->
                if (child.valid && child !in visited) stack.add(child)
            }
        }
        return result
    }

    private fun applyMaterialTint(entities: List<Entity>, base: Color4, emissive: Color4) {
        entities.forEach { entity ->
            if (!entity.valid) return@forEach
            val modelComponent = entity.components[ModelComponent::class.java] ?: return@forEach
            modelComponent.materials.forEach { mat ->
                val pbr = mat as? PhysicallyBasedMaterial ?: return@forEach
                pbr.setBaseColor(base)
                pbr.setEmissiveColor(emissive)
            }
        }
    }

    fun dispose() {
        if (isDisposed) return
        isDisposed = true
        buildingNodes.clear()
        terrainMeshEntities = emptyList()
        waterMeshEntities = emptyList()
        loadedModelRoot?.takeIf { it.valid }?.let { model ->
            model.removeFromParent()
            model.destroy()
        }
        loadedModelRoot = null
        anchorEntities.forEach { entity ->
            if (entity.valid) {
                entity.removeFromParent()
                entity.destroy()
            }
        }
        anchorEntities.clear()
        rootEntity?.takeIf { it.valid }?.destroy()
        rootEntity = null
    }
}
