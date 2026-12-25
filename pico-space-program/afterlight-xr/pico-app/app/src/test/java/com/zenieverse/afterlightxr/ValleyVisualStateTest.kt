package com.zenieverse.afterlightxr

import com.zenieverse.afterlightxr.simulation.AfterlightSimulation
import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.Crisis
import com.zenieverse.afterlightxr.simulation.Outcome
import com.zenieverse.afterlightxr.spatial.ValleyNodeNames
import com.zenieverse.afterlightxr.spatial.ValleyVisualMapper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ValleyVisualStateTest {
    @Test fun canonicalNodeNamesAreStable() {
        assertEquals("node_valley_terrain", ValleyNodeNames.NODE_VALLEY_TERRAIN)
        assertEquals("node_water", ValleyNodeNames.NODE_WATER)
        assertEquals("node_site_shelter", ValleyNodeNames.NODE_SITE_SHELTER)
        assertEquals("node_site_water", ValleyNodeNames.NODE_SITE_WATER)
        assertEquals("node_site_farm", ValleyNodeNames.NODE_SITE_FARM)
        assertEquals("asset://afterlight_valley.glb", ValleyNodeNames.VALLEY_MODEL_URI)
    }

    @Test fun unbuiltSitesStartHidden() {
        val visual = ValleyVisualMapper.snapshot(AfterlightSimulation.initial())
        assertFalse(visual.shelter.visible)
        assertFalse(visual.waterCollector.visible)
        assertFalse(visual.farm.visible)
        assertEquals(0f, visual.shelter.scaleFactor, 0f)
    }

    @Test fun builtSitesBecomeVisibleAndScaleIsCapped() {
        val initial = AfterlightSimulation.initial()
        val one = initial.copy(buildings = initial.buildings + (Building.SHELTER to 1))
        val four = initial.copy(buildings = initial.buildings + (Building.SHELTER to 4))
        val many = initial.copy(buildings = initial.buildings + (Building.SHELTER to 12))
        val oneState = ValleyVisualMapper.snapshot(one).shelter
        val fourState = ValleyVisualMapper.snapshot(four).shelter
        val manyState = ValleyVisualMapper.snapshot(many).shelter
        assertTrue(oneState.visible)
        assertTrue(fourState.scaleFactor > oneState.scaleFactor)
        assertEquals(1.24f, fourState.scaleFactor, 0.0001f)
        assertEquals(fourState.scaleFactor, manyState.scaleFactor, 0f)
        assertFalse(ValleyVisualMapper.snapshot(one).farm.visible)
    }

    @Test fun crisisAndEndingAtmospheresAreDeterministicAndDistinct() {
        val initial = AfterlightSimulation.initial()
        val drought = ValleyVisualMapper.atmosphereFor(initial.copy(crisis = Crisis.DROUGHT))
        val shortage = ValleyVisualMapper.atmosphereFor(initial.copy(crisis = Crisis.FOOD_SHORTAGE))
        val flourishing = ValleyVisualMapper.atmosphereFor(initial.copy(outcome = Outcome.FLOURISHING))
        assertFalse(drought.terrainBase == shortage.terrainBase)
        assertFalse(flourishing.waterBase == drought.waterBase)
        assertEquals(drought, ValleyVisualMapper.atmosphereFor(initial.copy(crisis = Crisis.DROUGHT)))
    }
}
