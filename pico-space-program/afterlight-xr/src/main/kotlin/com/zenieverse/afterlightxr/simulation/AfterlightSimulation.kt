package com.zenieverse.afterlightxr.simulation

/** Deterministic platform-independent vertical slice. No Android/PICO/network dependency. */
enum class Resource { FOOD, WATER, WOOD, STONE, METAL }
enum class Building { SHELTER, WATER_COLLECTOR, FARM }
enum class CrewRole { GATHERER, BUILDER, GROWER }
enum class Crisis { DROUGHT, FOOD_SHORTAGE }
enum class Outcome { PLAYING, FLOURISHING, FRAGILE, COLLAPSE }

data class Inventory(
    val food: Int = 12, val water: Int = 12, val wood: Int = 10,
    val stone: Int = 4, val metal: Int = 2,
) {
    operator fun get(r: Resource): Int = when (r) {
        Resource.FOOD -> food; Resource.WATER -> water; Resource.WOOD -> wood
        Resource.STONE -> stone; Resource.METAL -> metal
    }
    fun change(r: Resource, delta: Int): Inventory {
        val n = (get(r) + delta).coerceIn(0, 999)
        return when (r) {
            Resource.FOOD -> copy(food = n); Resource.WATER -> copy(water = n)
            Resource.WOOD -> copy(wood = n); Resource.STONE -> copy(stone = n)
            Resource.METAL -> copy(metal = n)
        }
    }
    fun canAfford(cost: Map<Resource, Int>) = cost.all { (r, n) -> n >= 0 && get(r) >= n }
    fun spend(cost: Map<Resource, Int>): Inventory {
        require(canAfford(cost)) { "Insufficient resources" }
        return cost.entries.fold(this) { acc, e -> acc.change(e.key, -e.value) }
    }
}
data class Crews(val gatherer: Int = 2, val builder: Int = 1, val grower: Int = 1) {
    fun count(r: CrewRole) = when (r) {
        CrewRole.GATHERER -> gatherer; CrewRole.BUILDER -> builder; CrewRole.GROWER -> grower
    }
    val total get() = gatherer + builder + grower
}
data class Settlement(
    val day: Int = 1, val inventory: Inventory = Inventory(), val crews: Crews = Crews(),
    val buildings: Map<Building, Int> = Building.entries.associateWith { 0 },
    val population: Int = 4, val health: Int = 80, val hope: Int = 70,
    val actionPoints: Int = 4, val crisis: Crisis? = null,
    val outcome: Outcome = Outcome.PLAYING,
    val log: List<String> = listOf("Day 1: Survivors reach the valley. Build, gather and endure."),
) { fun buildingCount(b: Building) = buildings[b] ?: 0 }

sealed interface GameAction {
    data class Gather(val resource: Resource) : GameAction
    data class Build(val building: Building) : GameAction
    data class AssignCrew(val role: CrewRole, val count: Int) : GameAction
    data class ResolveCrisis(val choice: Int) : GameAction
    data object AdvanceDay : GameAction
}

object AfterlightSimulation {
    private const val MAX_LOG = 20
    private val costs = mapOf(
        Building.SHELTER to mapOf(Resource.WOOD to 5, Resource.STONE to 2),
        Building.WATER_COLLECTOR to mapOf(Resource.WOOD to 4, Resource.METAL to 1),
        Building.FARM to mapOf(Resource.WOOD to 3, Resource.STONE to 1),
    )
    const val MAX_CAMPAIGN_DAY = 10
    const val BUILD_ACTION_COST = 2
    const val GATHER_ACTION_COST = 1
    const val CRISIS_RESOURCE_COST = 3

    fun initial() = Settlement()

    fun buildCost(building: Building): Map<Resource, Int> = costs.getValue(building)

    fun canBuild(s: Settlement, b: Building): Boolean =
        s.outcome == Outcome.PLAYING &&
            s.actionPoints >= BUILD_ACTION_COST &&
            s.crews.builder >= 1 &&
            s.inventory.canAfford(costs.getValue(b))

    fun buildBlocker(s: Settlement, b: Building): String? = when {
        s.outcome != Outcome.PLAYING -> "Campaign ended"
        s.crews.builder < 1 -> "Assign at least 1 Builder"
        s.actionPoints < BUILD_ACTION_COST -> "Requires $BUILD_ACTION_COST AP"
        !s.inventory.canAfford(costs.getValue(b)) -> "Insufficient resources"
        else -> null
    }

    fun gatherYield(s: Settlement, r: Resource): Int = when (r) {
        Resource.FOOD -> 2 + s.crews.grower
        Resource.WATER -> 2 + s.crews.gatherer / 2
        Resource.WOOD -> 2 + s.crews.gatherer
        Resource.STONE -> 1 + s.crews.builder / 2
        Resource.METAL -> 1
    }

    fun canAdvanceDay(s: Settlement): Boolean =
        s.outcome == Outcome.PLAYING && s.crisis == null && s.actionPoints == 0

    fun apply(s: Settlement, a: GameAction): Settlement {
        if (s.outcome != Outcome.PLAYING) return s
        return when (a) {
            is GameAction.Gather -> gather(s, a.resource)
            is GameAction.Build -> build(s, a.building)
            is GameAction.AssignCrew -> assign(s, a.role, a.count)
            is GameAction.ResolveCrisis -> resolve(s, a.choice)
            GameAction.AdvanceDay -> advance(s)
        }
    }
    private fun note(s: Settlement, message: String) = s.copy(log = (s.log + message).takeLast(MAX_LOG))
    private fun gather(s: Settlement, r: Resource): Settlement {
        if (s.actionPoints < 1) return s
        val n = when (r) {
            Resource.FOOD -> 2 + s.crews.grower
            Resource.WATER -> 2 + s.crews.gatherer / 2
            Resource.WOOD -> 2 + s.crews.gatherer
            Resource.STONE -> 1 + s.crews.builder / 2
            Resource.METAL -> 1
        }
        return note(s.copy(inventory = s.inventory.change(r, n), actionPoints = s.actionPoints - 1), "Gathered $n $r.")
    }
    private fun build(s: Settlement, b: Building): Settlement {
        if (s.actionPoints < 2 || s.crews.builder < 1) return s
        val cost = costs.getValue(b)
        if (!s.inventory.canAfford(cost)) return s
        return note(s.copy(
            inventory = s.inventory.spend(cost),
            buildings = s.buildings + (b to (s.buildingCount(b) + 1)),
            actionPoints = s.actionPoints - 2, hope = (s.hope + 3).coerceAtMost(100),
        ), "Built $b.")
    }
    private fun assign(s: Settlement, role: CrewRole, n: Int): Settlement {
        if (n < 0 || n > s.population) return s
        val c = when (role) {
            CrewRole.GATHERER -> {
                if (s.crews.builder + s.crews.grower > s.population - n) return s
                s.crews.copy(gatherer = n)
            }
            CrewRole.BUILDER -> {
                val gatherers = s.population - n - s.crews.grower
                if (gatherers < 0) return s
                s.crews.copy(gatherer = gatherers, builder = n)
            }
            CrewRole.GROWER -> {
                val gatherers = s.population - n - s.crews.builder
                if (gatherers < 0) return s
                s.crews.copy(gatherer = gatherers, grower = n)
            }
        }
        return note(s.copy(crews = c), "Reassigned $role crew to $n.")
    }
    private fun resolve(s: Settlement, choice: Int): Settlement {
        val crisis = s.crisis ?: return s
        if (choice !in 0..1) return s
        val updated = when (crisis) {
            Crisis.DROUGHT -> if (choice == 0) {
                if (s.inventory.water < 3) return s
                s.copy(inventory = s.inventory.change(Resource.WATER, -3), hope = s.hope + 2)
            } else s.copy(health = s.health - 12, hope = s.hope - 5)
            Crisis.FOOD_SHORTAGE -> if (choice == 0) {
                if (s.inventory.food < 3) return s
                s.copy(inventory = s.inventory.change(Resource.FOOD, -3), hope = s.hope + 2)
            } else s.copy(health = s.health - 10, hope = s.hope - 6)
        }
        return note(updated.copy(crisis = null, health = updated.health.coerceIn(0, 100),
            hope = updated.hope.coerceIn(0, 100)), "Resolved $crisis with option $choice.")
    }
    private fun advance(s: Settlement): Settlement {
        if (s.crisis != null || s.actionPoints > 0) return s
        val foodDelta = s.crews.grower * 2 + s.buildingCount(Building.FARM) * 4 - s.population
        val waterDelta = s.crews.gatherer + s.buildingCount(Building.WATER_COLLECTOR) * 4 - s.population
        val food = s.inventory.change(Resource.FOOD, foodDelta)
        val water = s.inventory.change(Resource.WATER, waterDelta)
        val wood = s.inventory.change(Resource.WOOD, s.crews.gatherer)
        val shortage = food.food == 0 || water.water == 0
        val health = (s.health + if (shortage) -12 else 2).coerceIn(0, 100)
        val hope = (s.hope + if (shortage) -8 else 2).coerceIn(0, 100)
        val day = s.day + 1
        val crisis = if (day % 3 == 0) {
            if (water.water <= food.food) Crisis.DROUGHT else Crisis.FOOD_SHORTAGE
        } else null
        val ending = when {
            health <= 0 || (food.food == 0 && water.water == 0) -> Outcome.COLLAPSE
            day >= 10 && health >= 70 && hope >= 70 && s.buildingCount(Building.SHELTER) > 0 -> Outcome.FLOURISHING
            day >= 10 -> Outcome.FRAGILE
            else -> Outcome.PLAYING
        }
        return note(s.copy(day = day, inventory = food.copy(water = water.water, wood = wood.wood),
            health = health, hope = hope, actionPoints = 4, crisis = crisis, outcome = ending),
            "Day $day begins. " + if (shortage) "Supplies are critical." else "The settlement endures.")
    }
}
