package com.zenieverse.afterlightxr

import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.CrewRole
import com.zenieverse.afterlightxr.simulation.GameAction
import com.zenieverse.afterlightxr.simulation.Outcome
import com.zenieverse.afterlightxr.simulation.Resource
import com.zenieverse.afterlightxr.state.AfterlightSessionState
import com.zenieverse.afterlightxr.state.CommandTab
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AfterlightSessionStateTest {

    @Test
    fun pauseBlocksSimulationMutationsUntilResumed() {
        val session = AfterlightSessionState()
        val before = session.current.settlement
        session.togglePause()
        assertTrue(session.current.isPaused)

        session.dispatch(GameAction.Gather(Resource.FOOD))
        assertEquals(before, session.current.settlement)

        session.togglePause()
        assertFalse(session.current.isPaused)
        session.dispatch(GameAction.Gather(Resource.FOOD))
        assertEquals(before.actionPoints - 1, session.current.settlement.actionPoints)
    }

    @Test
    fun siteSelectionSwitchesToBuildTabAndRestartResetsState() {
        val session = AfterlightSessionState()
        session.dismissOnboarding()
        assertFalse(session.current.showOnboarding)

        session.selectSite(Building.SHELTER)
        assertEquals(Building.SHELTER, session.current.selectedSite)
        assertEquals(CommandTab.BUILD, session.current.activeTab)

        session.dispatch(GameAction.Build(Building.SHELTER))
        assertEquals(1, session.current.settlement.buildingCount(Building.SHELTER))

        session.restart()
        assertEquals(1, session.current.settlement.day)
        assertEquals(0, session.current.settlement.buildingCount(Building.SHELTER))
        assertEquals(Outcome.PLAYING, session.current.settlement.outcome)
    }

    @Test
    fun crewAndRecenterActionsPreserveConsistency() {
        val session = AfterlightSessionState()
        val initialRecenter = session.current.recenterRevision
        session.recenterValley()
        assertEquals(initialRecenter + 1, session.current.recenterRevision)

        session.dispatch(GameAction.AssignCrew(CrewRole.GROWER, 2))
        assertEquals(2, session.current.settlement.crews.grower)
        assertEquals(session.current.settlement.population, session.current.settlement.crews.total)
    }
}
