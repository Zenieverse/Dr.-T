package com.zenieverse.afterlightxr.spatial

import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.Crisis
import com.zenieverse.afterlightxr.simulation.Outcome
import com.zenieverse.afterlightxr.simulation.Settlement

/** Pure projection from authoritative game state to named GLB node presentation. */
object ValleyNodeNames {
    const val TERRAIN = "node_valley_terrain"
    const val WATER = "node_water"
    const val SHELTER = "node_site_shelter"
    const val WATER_COLLECTOR = "node_site_water"
    const val FARM = "node_site_farm"
}

data class ValleyNodeState(
    val visible: Boolean,
    val scale: Float,
)

data class ValleyVisualState(
    val buildings: Map<String, ValleyNodeState>,
    val terrainTint: List<Float>,
    val waterTint: List<Float>,
)

object ValleyVisualMapper {
    fun map(settlement: Settlement): ValleyVisualState {
        fun building(building: Building): ValleyNodeState {
            val count = settlement.buildingCount(building)
            return ValleyNodeState(
                visible = count > 0,
                scale = (1f + count.coerceAtMost(4) * 0.07f).coerceAtMost(1.28f),
            )
        }
        val tints = when {
            settlement.outcome == Outcome.FLOURISHING ->
                listOf(0.45f, 0.72f, 0.42f, 1f) to listOf(0.18f, 0.62f, 0.78f, 1f)
            settlement.outcome == Outcome.COLLAPSE ->
                listOf(0.38f, 0.31f, 0.29f, 1f) to listOf(0.25f, 0.31f, 0.34f, 1f)
            settlement.crisis == Crisis.DROUGHT ->
                listOf(0.72f, 0.54f, 0.29f, 1f) to listOf(0.48f, 0.38f, 0.24f, 1f)
            settlement.crisis == Crisis.FOOD_SHORTAGE ->
                listOf(0.58f, 0.43f, 0.31f, 1f) to listOf(0.30f, 0.48f, 0.52f, 1f)
            settlement.outcome == Outcome.FRAGILE ->
                listOf(0.58f, 0.49f, 0.34f, 1f) to listOf(0.27f, 0.43f, 0.49f, 1f)
            else -> listOf(0.42f, 0.49f, 0.43f, 1f) to listOf(0.20f, 0.52f, 0.65f, 1f)
        }
        return ValleyVisualState(
            buildings = mapOf(
                ValleyNodeNames.SHELTER to building(Building.SHELTER),
                ValleyNodeNames.WATER_COLLECTOR to building(Building.WATER_COLLECTOR),
                ValleyNodeNames.FARM to building(Building.FARM),
            ),
            terrainTint = tints.first,
            waterTint = tints.second,
        )
    }
}
