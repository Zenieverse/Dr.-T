package com.zenieverse.afterlightxr.spatial

import com.pico.spatial.core.ecs.Entity
import com.pico.spatial.core.ecs.ModelComponent
import com.pico.spatial.core.ecs.TransformComponent
import com.pico.spatial.core.ecs.resource.PhysicallyBasedMaterial
import com.pico.spatial.core.math.Color4
import com.pico.spatial.core.math.EulerAngles
import com.pico.spatial.core.math.Vector3
import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.Crisis
import com.zenieverse.afterlightxr.simulation.Outcome
import com.zenieverse.afterlightxr.simulation.Settlement

/**
 * Spatial layout constants tuned for seated, comfortable viewing inside a PICO Spatial Stage.
 * Keeps all primary HUD and construction panels within 1.55m–2.25m with stable horizon alignment.
 */
object ValleySpatialLayout {
    val VALLEY_ROOT_POSITION = Vector3(0f, 0f, 0f)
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

/**
 * Optional asset-bundle hook so authored USDZ valley meshes (terrain, mountains, ruins,
 * water basin, forest, and settlement structures) can be mounted onto the Stage ECS hierarchy
 * once compiled on a supported Windows/macOS PICO toolchain host.
 */
interface ValleyModelAttachment {
    fun applyConditionTint(entity: Entity, settlement: Settlement) {
        val material =
            entity.components[ModelComponent::class.java]?.materials?.firstOrNull()
                as? PhysicallyBasedMaterial ?: return
        val tint = ValleyAtmospherePalette.ambientTint(settlement)
        material.setBaseColor(tint.base)
        material.setEmissiveColor(tint.emissive)
    }
}

data class AtmosphereTint(
    val base: Color4,
    val emissive: Color4,
    val moodLabel: String,
    val description: String,
)

object ValleyAtmospherePalette {
    fun ambientTint(s: Settlement): AtmosphereTint = when {
        s.outcome == Outcome.FLOURISHING -> AtmosphereTint(
            base = Color4(0.24f, 0.56f, 0.42f, 1f),
            emissive = Color4(0.08f, 0.22f, 0.14f, 0.35f),
            moodLabel = "Restored Valley",
            description = "Clean water channels shimmer and terraced fields glow at dawn.",
        )
        s.outcome == Outcome.FRAGILE -> AtmosphereTint(
            base = Color4(0.62f, 0.48f, 0.24f, 1f),
            emissive = Color4(0.14f, 0.10f, 0.04f, 0.25f),
            moodLabel = "Fragile Dawn",
            description = "The valley endures under haze. Shelter and reserves remain strained.",
        )
        s.outcome == Outcome.COLLAPSE -> AtmosphereTint(
            base = Color4(0.38f, 0.22f, 0.22f, 1f),
            emissive = Color4(0.12f, 0.04f, 0.04f, 0.2f),
            moodLabel = "Abandoned Ruins",
            description = "Cold wind crosses empty terraces. The settlement could not hold.",
        )
        s.crisis == Crisis.DROUGHT -> AtmosphereTint(
            base = Color4(0.66f, 0.46f, 0.22f, 1f),
            emissive = Color4(0.18f, 0.10f, 0.02f, 0.25f),
            moodLabel = "Drought Haze",
            description = "The riverbed runs low beneath dry mountain air.",
        )
        s.crisis == Crisis.FOOD_SHORTAGE -> AtmosphereTint(
            base = Color4(0.56f, 0.36f, 0.26f, 1f),
            emissive = Color4(0.16f, 0.08f, 0.04f, 0.25f),
            moodLabel = "Sparse Harvest",
            description = "Terraced plots need tending before stores run thin.",
        )
        s.day >= 6 -> AtmosphereTint(
            base = Color4(0.28f, 0.44f, 0.42f, 1f),
            emissive = Color4(0.05f, 0.12f, 0.10f, 0.2f),
            moodLabel = "Recovering Basin",
            description = "First sprouts and smoke from rebuilt hearths steady the valley.",
        )
        else -> AtmosphereTint(
            base = Color4(0.32f, 0.36f, 0.40f, 1f),
            emissive = Color4(0.04f, 0.06f, 0.08f, 0.18f),
            moodLabel = "Post-Collapse Valley",
            description = "Broken stone arches overlook quiet water and iron-streaked ridges.",
        )
    }
}

/**
 * Owns lifecycle-safe ECS anchor entities for the Afterlight valley Stage.
 * Uses only verified PICO Spatial SDK 6.3.x ECS APIs.
 */
class ValleySceneController : ValleyModelAttachment {
    private var rootEntity: Entity? = null
    private val anchorEntities = mutableListOf<Entity>()
    private var lastAppliedRevision: Int = -1

    fun attachRoot(root: Entity) {
        if (rootEntity === root) return
        rootEntity = root
        root.components[TransformComponent::class.java]?.apply {
            setPosition(ValleySpatialLayout.VALLEY_ROOT_POSITION)
            setEulerAngles(EulerAngles(0f, 0f, 0f))
            setScaleVector(Vector3(1f, 1f, 1f))
        }
    }

    fun registerAnchor(entity: Entity, position: Vector3, eulerAngles: EulerAngles = EulerAngles(0f, 0f, 0f)) {
        entity.components[TransformComponent::class.java]?.apply {
            setPosition(position)
            setEulerAngles(eulerAngles)
        }
        anchorEntities.add(entity)
    }

    fun sync(settlement: Settlement, recenterRevision: Int) {
        if (recenterRevision != lastAppliedRevision) {
            lastAppliedRevision = recenterRevision
            rootEntity?.components[TransformComponent::class.java]?.apply {
                setPosition(ValleySpatialLayout.VALLEY_ROOT_POSITION)
                setEulerAngles(EulerAngles(0f, 0f, 0f))
            }
        }
        rootEntity?.takeIf { it.valid }?.let { applyConditionTint(it, settlement) }
    }

    fun dispose() {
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
