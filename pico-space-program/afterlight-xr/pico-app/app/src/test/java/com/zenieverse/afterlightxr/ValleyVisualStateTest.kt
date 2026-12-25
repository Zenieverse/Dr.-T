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
        assertEquals("node_valley_terrain", ValleyNodeNames.TERRAIN)
        assertEquals("node_water", ValleyNodeNames.WATER)
        assertEquals("node_site_shelter", ValleyNodeNames.SHELTER)
        assertEquals("node_site_water", ValleyNodeNames.WATER_COLLECTOR)
        assertEquals("node_site_farm", ValleyNodeNames.FARM)
    }

    @Test fun unbuiltSitesStartHidden() {
        val state = ValleyVisualMapper.map(AfterlightSimulation.initial())
        assertTrue(state.buildings.values.all { !it.visible })
        assertEquals(1f, state.buildings.getValue(ValleyNodeNames.SHELTER).scale, 0f)
    }

    @Test fun builtSitesBecomeVisibleAndGrowMonotonicallyWithCap() {
        var settlement = AfterlightSimulation.initial()
        val one = settlement.copy(buildings = settlement.buildings + (Building.SHELTER to 1))
        val four = settlement.copy(buildings = settlement.buildings + (Building.SHELTER to 4))
        val many = settlement.copy(buildings = settlement.buildings + (Building.SHELTER to 12))
        val oneState = ValleyVisualMapper.map(one).buildings.getValue(ValleyNodeNames.SHELTER)
        val fourState = ValleyVisualMapper.map(four).buildings.getValue(ValleyNodeNames.SHELTER)
        val manyState = ValleyVisualMapper.map(many).buildings.getValue(ValleyNodeNames.SHELTER)
        assertTrue(oneState.visible)
        assertTrue(fourState.scale > oneState.scale)
        assertEquals(1.28f, fourState.scale, 0f)
        assertEquals(fourState.scale, manyState.scale, 0f)
    }

    @Test fun crisisAndEndingTintsAreDeterministicAndDistinct() {
        val initial = AfterlightSimulation.initial()
        val drought = ValleyVisualMapper.map(initial.copy(crisis = Crisis.DROUGHT))
        val shortage = ValleyVisualMapper.map(initial.copy(crisis = Crisis.FOOD_SHORTAGE))
        val flourishing = ValleyVisualMapper.map(initial.copy(outcome = Outcome.FLOURISHING))
        assertFalse(drought.terrainTint == shortage.terrainTint)
        assertFalse(flourishing.waterTint == drought.waterTint)
        assertEquals(drought, ValleyVisualMapper.map(initial.copy(crisis = Crisis.DROUGHT)))
    }
}
