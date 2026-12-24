package com.zenieverse.afterlightxr.simulation

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class AfterlightSimulationTest {
    @Test fun initialStateIsDeterministic() = assertEquals(AfterlightSimulation.initial(), AfterlightSimulation.initial())
    @Test fun gatheringConsumesAnActionAndAddsResources() {
        val s = AfterlightSimulation.initial()
        val n = AfterlightSimulation.apply(s, GameAction.Gather(Resource.WOOD))
        assertEquals(3, n.actionPoints); assertTrue(n.inventory.wood > s.inventory.wood)
    }
    @Test fun unaffordableBuildIsRejected() {
        val s = AfterlightSimulation.initial().copy(inventory = Inventory(wood = 2, stone = 0))
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.Build(Building.SHELTER)))
    }
    @Test fun affordableBuildConsumesCostAndActions() {
        val s = AfterlightSimulation.initial().copy(inventory = Inventory(wood = 10, stone = 4),
            crews = Crews(gatherer = 1, builder = 2, grower = 1))
        val n = AfterlightSimulation.apply(s, GameAction.Build(Building.SHELTER))
        assertEquals(1, n.buildingCount(Building.SHELTER)); assertEquals(5, n.inventory.wood)
        assertEquals(2, n.actionPoints)
    }
    @Test fun crewAssignmentPreservesPopulation() {
        val s = AfterlightSimulation.initial()
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.GROWER, 4)))
        val maxGrowers = AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.GROWER, 3))
        assertEquals(3, maxGrowers.crews.grower)
        assertEquals(s.population, maxGrowers.crews.total)
        val n = AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.GROWER, 2))
        assertEquals(2, n.crews.grower)
        assertEquals(s.population, n.crews.total)
    }
    @Test fun dayAdvanceResetsActionPoints() {
        val n = AfterlightSimulation.apply(AfterlightSimulation.initial().copy(actionPoints = 0), GameAction.AdvanceDay)
        assertEquals(2, n.day); assertEquals(4, n.actionPoints)
    }
    @Test fun crisisRequiresValidChoice() {
        val s = AfterlightSimulation.initial().copy(crisis = Crisis.DROUGHT)
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.ResolveCrisis(2)))
        val n = AfterlightSimulation.apply(s, GameAction.ResolveCrisis(1))
        assertEquals(null, n.crisis); assertTrue(n.health < s.health)
    }
    @Test fun terminalStateIgnoresFurtherActions() {
        val s = AfterlightSimulation.initial().copy(outcome = Outcome.COLLAPSE)
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.Gather(Resource.FOOD)))
    }
}
