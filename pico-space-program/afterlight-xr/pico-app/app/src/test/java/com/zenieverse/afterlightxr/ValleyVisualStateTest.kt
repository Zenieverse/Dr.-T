package com.zenieverse.afterlightxr

import com.zenieverse.afterlightxr.simulation.AfterlightSimulation
import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.Crisis
import com.zenieverse.afterlightxr.simulation.GameAction
import com.zenieverse.afterlightxr.simulation.Outcome
import com.zenieverse.afterlightxr.spatial.RgbaColor
import com.zenieverse.afterlightxr.spatial.ValleyNodeNames
import com.zenieverse.afterlightxr.spatial.ValleyVisualMapper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Pure JVM unit tests for mapping authoritative [Settlement] state to 3D diorama node states.
 * These tests do NOT exercise PICO SDK rendering or emulator runtime behavior.
 */
class ValleyVisualStateTest {
    @Test
    fun canonicalNodeNamesAndModelUriMatchGeneratedGlb() {
        assertEquals("asset://afterlight_valley.glb", ValleyNodeNames.VALLEY_MODEL_URI)
        assertEquals("node_valley_terrain", ValleyNodeNames.NODE_VALLEY_TERRAIN)
        assertEquals("node_water", ValleyNodeNames.NODE_WATER)
        assertEquals("node_site_shelter", ValleyNodeNames.NODE_SITE_SHELTER)
        assertEquals("node_site_water", ValleyNodeNames.NODE_SITE_WATER)
        assertEquals("node_site_farm", ValleyNodeNames.NODE_SITE_FARM)
    }

    @Test
    fun initialSettlementShowsNoConstructedBuildings() {
        val visual = ValleyVisualMapper.snapshot(AfterlightSimulation.initial())
        assertFalse(visual.shelter.visible)
        assertFalse(visual.waterCollector.visible)
        assertFalse(visual.farm.visible)
    }

    @Test
    fun buildingVisibilityTracksAuthoritativeConstructionCounts() {
        val s0 = AfterlightSimulation.initial()
        val s1 = AfterlightSimulation.apply(s0, GameAction.Build(Building.SHELTER))
        assertEquals(1, s1.buildingCount(Building.SHELTER))

        val visual = ValleyVisualMapper.snapshot(s1)
        assertTrue(visual.shelter.visible)
        assertEquals(1.0f, visual.shelter.scaleFactor, 0.0001f)
        assertFalse(visual.waterCollector.visible)
        assertFalse(visual.farm.visible)
    }

    @Test
    fun upgradeScalingIsMonotonicAndCapped() {
        val hidden = ValleyVisualMapper.buildingNodeState(0)
        val level1 = ValleyVisualMapper.buildingNodeState(1)
        val level2 = ValleyVisualMapper.buildingNodeState(2)
        val level3 = ValleyVisualMapper.buildingNodeState(3)
        val level10 = ValleyVisualMapper.buildingNodeState(10)

        assertFalse(hidden.visible)
        assertTrue(level1.visible && level2.visible && level3.visible && level10.visible)
        assertEquals(1.0f, level1.scaleFactor, 0.0001f)
        assertTrue(level2.scaleFactor > level1.scaleFactor)
        assertTrue(level3.scaleFactor > level2.scaleFactor)
        assertEquals(1.28f, level10.scaleFactor, 0.0001f)
    }

    @Test
    fun atmosphereTintsRespondDeterministicallyToCrisesAndOutcomes() {
        val base = AfterlightSimulation.initial()
        val drought = base.copy(crisis = Crisis.DROUGHT)
        val shortage = base.copy(crisis = Crisis.FOOD_SHORTAGE)
        val recovering = base.copy(day = 6)
        val flourishing = base.copy(day = 10, outcome = Outcome.FLOURISHING)
        val fragile = base.copy(day = 10, outcome = Outcome.FRAGILE)
        val collapse = base.copy(day = 10, outcome = Outcome.COLLAPSE)

        val states = listOf(base, drought, shortage, recovering, flourishing, fragile, collapse)
            .map { ValleyVisualMapper.atmosphereFor(it) }

        assertEquals(states.size, states.map { it.moodLabel }.toSet().size)
        assertNotEquals(
            ValleyVisualMapper.atmosphereFor(base).waterBase,
            ValleyVisualMapper.atmosphereFor(drought).waterBase,
        )
        states.forEach { atmo ->
            listOf(atmo.terrainBase, atmo.terrainEmissive, atmo.waterBase, atmo.waterEmissive).forEach { c ->
                assertColorInUnitRange(c)
            }
        }
    }

    private fun assertColorInUnitRange(c: RgbaColor) {
        assertTrue("r out of range: ${c.r}", c.r in 0f..1f)
        assertTrue("g out of range: ${c.g}", c.g in 0f..1f)
        assertTrue("b out of range: ${c.b}", c.b in 0f..1f)
        assertTrue("a out of range: ${c.a}", c.a in 0f..1f)
    }
}
