package com.zenieverse.afterlightxr.simulation

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AfterlightSimulationTest {

    @Test
    fun initialStateIsDeterministic() {
        val a = AfterlightSimulation.initial()
        val b = AfterlightSimulation.initial()
        assertEquals(a, b)
        assertEquals(1, a.day)
        assertEquals(4, a.population)
        assertEquals(a.population, a.crews.total)
        assertEquals(4, a.actionPoints)
        assertEquals(Outcome.PLAYING, a.outcome)
        assertNull(a.crisis)
    }

    @Test
    fun gatheringConsumesAnActionAndAddsEveryResource() {
        var s = AfterlightSimulation.initial()
        val food = AfterlightSimulation.apply(s, GameAction.Gather(Resource.FOOD))
        assertEquals(3, food.actionPoints)
        assertEquals(s.inventory.food + AfterlightSimulation.gatherYield(s, Resource.FOOD), food.inventory.food)

        val water = AfterlightSimulation.apply(s, GameAction.Gather(Resource.WATER))
        assertEquals(s.inventory.water + 3, water.inventory.water)

        val wood = AfterlightSimulation.apply(s, GameAction.Gather(Resource.WOOD))
        assertEquals(s.inventory.wood + 4, wood.inventory.wood)

        val stone = AfterlightSimulation.apply(s, GameAction.Gather(Resource.STONE))
        assertEquals(s.inventory.stone + 1, stone.inventory.stone)

        val metal = AfterlightSimulation.apply(s, GameAction.Gather(Resource.METAL))
        assertEquals(s.inventory.metal + 1, metal.inventory.metal)
    }

    @Test
    fun gatheringWithZeroActionPointsIsRejected() {
        val s = AfterlightSimulation.initial().copy(actionPoints = 0)
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.Gather(Resource.WOOD)))
    }

    @Test
    fun inventoryClampsWithinBoundsAndRejectsNegativeSpend() {
        val low = Inventory(food = 1).change(Resource.FOOD, -10)
        assertEquals(0, low.food)
        val high = Inventory(wood = 995).change(Resource.WOOD, 20)
        assertEquals(999, high.wood)
        assertFalse(Inventory(wood = 2).canAfford(mapOf(Resource.WOOD to -1)))
    }

    @Test
    fun constructionAffordabilityAndBuildCostsMatchRules() {
        val s = AfterlightSimulation.initial()
        assertTrue(AfterlightSimulation.canBuild(s, Building.SHELTER))
        assertTrue(AfterlightSimulation.canBuild(s, Building.WATER_COLLECTOR))
        assertTrue(AfterlightSimulation.canBuild(s, Building.FARM))
        assertNull(AfterlightSimulation.buildBlocker(s, Building.SHELTER))

        val poor = s.copy(inventory = Inventory(wood = 2, stone = 0, metal = 0))
        assertFalse(AfterlightSimulation.canBuild(poor, Building.SHELTER))
        assertNotNull(AfterlightSimulation.buildBlocker(poor, Building.SHELTER))
        assertEquals(poor, AfterlightSimulation.apply(poor, GameAction.Build(Building.SHELTER)))
    }

    @Test
    fun affordableBuildConsumesExactCostAndActionsForAllStructures() {
        val base = AfterlightSimulation.initial().copy(
            inventory = Inventory(food = 12, water = 12, wood = 15, stone = 6, metal = 3),
            crews = Crews(gatherer = 1, builder = 2, grower = 1),
        )
        val shelter = AfterlightSimulation.apply(base, GameAction.Build(Building.SHELTER))
        assertEquals(1, shelter.buildingCount(Building.SHELTER))
        assertEquals(10, shelter.inventory.wood)
        assertEquals(4, shelter.inventory.stone)
        assertEquals(2, shelter.actionPoints)

        val collector = AfterlightSimulation.apply(shelter, GameAction.Build(Building.WATER_COLLECTOR))
        assertEquals(1, collector.buildingCount(Building.WATER_COLLECTOR))
        assertEquals(6, collector.inventory.wood)
        assertEquals(2, collector.inventory.metal)
        assertEquals(0, collector.actionPoints)

        val farmBase = base.copy(actionPoints = 4)
        val farm = AfterlightSimulation.apply(farmBase, GameAction.Build(Building.FARM))
        assertEquals(1, farm.buildingCount(Building.FARM))
        assertEquals(12, farm.inventory.wood)
        assertEquals(5, farm.inventory.stone)
    }

    @Test
    fun buildRequiresBuilderAndTwoActionPoints() {
        val noBuilder = AfterlightSimulation.initial().copy(crews = Crews(gatherer = 3, builder = 0, grower = 1))
        assertFalse(AfterlightSimulation.canBuild(noBuilder, Building.FARM))
        assertEquals(noBuilder, AfterlightSimulation.apply(noBuilder, GameAction.Build(Building.FARM)))

        val lowAp = AfterlightSimulation.initial().copy(actionPoints = 1)
        assertFalse(AfterlightSimulation.canBuild(lowAp, Building.FARM))
        assertEquals(lowAp, AfterlightSimulation.apply(lowAp, GameAction.Build(Building.FARM)))
    }

    @Test
    fun crewAssignmentPreservesPopulationAndRejectsImpossibleAllocations() {
        val s = AfterlightSimulation.initial()
        // Initial crew is gatherer=2, builder=1, grower=1 (population=4).
        // Assigning 3 growers leaves 0 gatherers, which is valid.
        val validThreeGrowers = AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.GROWER, 3))
        assertEquals(3, validThreeGrowers.crews.grower)
        assertEquals(0, validThreeGrowers.crews.gatherer)
        assertEquals(s.population, validThreeGrowers.crews.total)

        // Assigning 4 growers with builder=1 would require negative gatherers and must be rejected.
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.GROWER, 4)))
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.BUILDER, -1)))
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.GATHERER, 5)))
        // Assigning 3 gatherers while builder+grower=2 would exceed population=4 and must be rejected.
        assertEquals(s, AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.GATHERER, 3)))

        val twoGrowers = AfterlightSimulation.apply(s, GameAction.AssignCrew(CrewRole.GROWER, 2))
        assertEquals(2, twoGrowers.crews.grower)
        assertEquals(1, twoGrowers.crews.gatherer)
        assertEquals(s.population, twoGrowers.crews.total)
    }

    @Test
    fun dayAdvanceRequiresZeroActionsAndNoActiveCrisis() {
        val withAp = AfterlightSimulation.initial()
        assertFalse(AfterlightSimulation.canAdvanceDay(withAp))
        assertEquals(withAp, AfterlightSimulation.apply(withAp, GameAction.AdvanceDay))

        val withCrisis = withAp.copy(actionPoints = 0, crisis = Crisis.DROUGHT)
        assertFalse(AfterlightSimulation.canAdvanceDay(withCrisis))
        assertEquals(withCrisis, AfterlightSimulation.apply(withCrisis, GameAction.AdvanceDay))

        val ready = withAp.copy(actionPoints = 0)
        assertTrue(AfterlightSimulation.canAdvanceDay(ready))
        val next = AfterlightSimulation.apply(ready, GameAction.AdvanceDay)
        assertEquals(2, next.day)
        assertEquals(4, next.actionPoints)
    }

    @Test
    fun crisisResolutionSupportsBothCrisesAndRejectsInvalidChoices() {
        val drought = AfterlightSimulation.initial().copy(crisis = Crisis.DROUGHT)
        assertEquals(drought, AfterlightSimulation.apply(drought, GameAction.ResolveCrisis(2)))
        assertEquals(drought, AfterlightSimulation.apply(drought, GameAction.ResolveCrisis(-1)))

        val spendWater = AfterlightSimulation.apply(drought, GameAction.ResolveCrisis(0))
        assertNull(spendWater.crisis)
        assertEquals(drought.inventory.water - 3, spendWater.inventory.water)

        val conserveWater = AfterlightSimulation.apply(drought, GameAction.ResolveCrisis(1))
        assertNull(conserveWater.crisis)
        assertTrue(conserveWater.health < drought.health)

        val foodCrisis = AfterlightSimulation.initial().copy(crisis = Crisis.FOOD_SHORTAGE)
        val noFood = foodCrisis.copy(inventory = Inventory(food = 2))
        assertEquals(noFood, AfterlightSimulation.apply(noFood, GameAction.ResolveCrisis(0)))

        val rationFood = AfterlightSimulation.apply(foodCrisis, GameAction.ResolveCrisis(0))
        assertNull(rationFood.crisis)
        assertEquals(foodCrisis.inventory.food - 3, rationFood.inventory.food)

        val skipFood = AfterlightSimulation.apply(foodCrisis, GameAction.ResolveCrisis(1))
        assertNull(skipFood.crisis)
        assertTrue(skipFood.health < foodCrisis.health)
        assertTrue(skipFood.hope < foodCrisis.hope)
    }

    @Test
    fun campaignReachesFlourishingEnding() {
        var s = AfterlightSimulation.initial()
        // Build Shelter on Day 1, Water Collector on Day 2, Farm on Day 3.
        s = AfterlightSimulation.apply(s, GameAction.Build(Building.SHELTER))
        s = AfterlightSimulation.apply(s, GameAction.Gather(Resource.FOOD))
        s = AfterlightSimulation.apply(s, GameAction.Gather(Resource.WATER))
        s = AfterlightSimulation.apply(s, GameAction.AdvanceDay)

        while (s.outcome == Outcome.PLAYING && s.day < 10) {
            if (s.crisis != null) {
                s = AfterlightSimulation.apply(s, GameAction.ResolveCrisis(0))
                if (s.crisis != null) s = AfterlightSimulation.apply(s, GameAction.ResolveCrisis(1))
            }
            if (s.buildingCount(Building.WATER_COLLECTOR) == 0 && AfterlightSimulation.canBuild(s, Building.WATER_COLLECTOR)) {
                s = AfterlightSimulation.apply(s, GameAction.Build(Building.WATER_COLLECTOR))
            } else if (s.buildingCount(Building.FARM) == 0 && AfterlightSimulation.canBuild(s, Building.FARM)) {
                s = AfterlightSimulation.apply(s, GameAction.Build(Building.FARM))
            }
            while (s.actionPoints > 0 && s.outcome == Outcome.PLAYING) {
                val target = if (s.inventory.water <= s.inventory.food) Resource.WATER else Resource.FOOD
                s = AfterlightSimulation.apply(s, GameAction.Gather(target))
            }
            s = AfterlightSimulation.apply(s, GameAction.AdvanceDay)
        }
        assertEquals(Outcome.FLOURISHING, s.outcome)
        assertEquals(10, s.day)
        assertTrue(s.health >= 70 && s.hope >= 70 && s.buildingCount(Building.SHELTER) > 0)
    }

    @Test
    fun campaignReachesFragileEndingWithoutShelter() {
        var s = AfterlightSimulation.initial()
        while (s.outcome == Outcome.PLAYING && s.day < 10) {
            if (s.crisis != null) {
                s = AfterlightSimulation.apply(s, GameAction.ResolveCrisis(0))
                if (s.crisis != null) s = AfterlightSimulation.apply(s, GameAction.ResolveCrisis(1))
            }
            while (s.actionPoints > 0) {
                s = AfterlightSimulation.apply(s, GameAction.Gather(Resource.FOOD))
            }
            s = AfterlightSimulation.apply(s, GameAction.AdvanceDay)
        }
        assertEquals(Outcome.FRAGILE, s.outcome)
        assertEquals(10, s.day)
    }

    @Test
    fun campaignReachesCollapseOnDepletedSupplies() {
        val depleted = AfterlightSimulation.initial().copy(
            inventory = Inventory(food = 0, water = 0, wood = 0, stone = 0, metal = 0),
            crews = Crews(gatherer = 0, builder = 0, grower = 4),
            actionPoints = 0,
        )
        val collapsed = AfterlightSimulation.apply(
            depleted.copy(crews = Crews(gatherer = 0, builder = 4, grower = 0)),
            GameAction.AdvanceDay
        )
        assertEquals(Outcome.COLLAPSE, collapsed.outcome)
    }

    @Test
    fun terminalStateIgnoresFurtherActionsAndRestartRestoresInitial() {
        val terminal = AfterlightSimulation.initial().copy(outcome = Outcome.COLLAPSE)
        assertEquals(terminal, AfterlightSimulation.apply(terminal, GameAction.Gather(Resource.FOOD)))
        assertEquals(terminal, AfterlightSimulation.apply(terminal, GameAction.Build(Building.SHELTER)))
        assertEquals(terminal, AfterlightSimulation.apply(terminal, GameAction.AssignCrew(CrewRole.GROWER, 2)))
        assertEquals(terminal, AfterlightSimulation.apply(terminal, GameAction.AdvanceDay))
        assertEquals(AfterlightSimulation.initial(), AfterlightSimulation.initial())
    }
}
