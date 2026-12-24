package com.zenieverse.afterlightxr.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pico.spatial.ui.design.Button
import com.pico.spatial.ui.design.Text
import com.pico.spatial.ui.foundation.material.backgroundMaterial
import com.pico.spatial.ui.platform.Material
import com.zenieverse.afterlightxr.simulation.AfterlightSimulation
import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.CrewRole
import com.zenieverse.afterlightxr.simulation.Crisis
import com.zenieverse.afterlightxr.simulation.GameAction
import com.zenieverse.afterlightxr.simulation.Outcome
import com.zenieverse.afterlightxr.simulation.Resource
import com.zenieverse.afterlightxr.simulation.Settlement
import com.zenieverse.afterlightxr.spatial.ValleyAtmospherePalette
import com.zenieverse.afterlightxr.state.AfterlightUiState
import com.zenieverse.afterlightxr.state.CommandTab

private val PanelBg = Color(0xCC0F172A)
private val CardBg = Color(0x991E293B)
private val Teal = Color(0xFF5EEAD4)
private val Amber = Color(0xFFFCD34D)
private val Rose = Color(0xFFFDA4AF)
private val Muted = Color(0xFFCBD5E1)

@Composable
fun ValleyHorizonPanel(settlement: Settlement) {
    val mood = ValleyAtmospherePalette.ambientTint(settlement)
    Column(
        modifier = Modifier
            .width(1260.dp)
            .clip(RoundedCornerShape(32.dp))
            .backgroundMaterial(enable = true, style = Material.Regular)
            .background(Color(0x9913222A))
            .padding(horizontal = 36.dp, vertical = 22.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text(
            text = "ASHEN VALLEY  ·  ${mood.moodLabel.uppercase()}",
            fontSize = 18.sp,
            fontWeight = FontWeight.Bold,
            color = Teal,
        )
        Text(
            text = "Ruined stone arches · Quiet water basin · Terraced soil · Iron ridges · Timber grove",
            fontSize = 16.sp,
            color = Muted,
        )
        Text(
            text = "Built: Shelter ×${settlement.buildingCount(Building.SHELTER)}  ·  " +
                "Water Collector ×${settlement.buildingCount(Building.WATER_COLLECTOR)}  ·  " +
                "Farm ×${settlement.buildingCount(Building.FARM)}",
            fontSize = 18.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White,
        )
    }
}

@Composable
fun SettlementSiteCard(
    building: Building,
    settlement: Settlement,
    isSelected: Boolean,
    isPaused: Boolean,
    onSelect: () -> Unit,
    onBuild: () -> Unit,
) {
    val count = settlement.buildingCount(building)
    val costText = AfterlightSimulation.buildCost(building).entries.joinToString(", ") { (r, n) -> "$n ${r.name}" }
    val blocker = AfterlightSimulation.buildBlocker(settlement, building)
    val title = when (building) {
        Building.SHELTER -> "Shelter Site"
        Building.WATER_COLLECTOR -> "Water Collector"
        Building.FARM -> "Terraced Farm"
    }
    val roleLine = when (building) {
        Building.SHELTER -> "Required for Flourishing ending"
        Building.WATER_COLLECTOR -> "+4 Water each day"
        Building.FARM -> "+4 Food each day"
    }

    Column(
        modifier = Modifier
            .width(340.dp)
            .clip(RoundedCornerShape(20.dp))
            .backgroundMaterial(enable = true, style = Material.Regular)
            .background(if (isSelected) Color(0xDD164E63) else PanelBg)
            .padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text(text = "$title  (×$count)", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color.White)
        Text(text = roleLine, fontSize = 14.sp, color = Teal)
        Text(text = "Cost: $costText · 2 AP · 1+ Builder", fontSize = 14.sp, color = Muted)
        if (blocker != null) {
            Text(text = blocker, fontSize = 13.sp, color = Amber)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Button(onClick = onSelect) {
                Text(text = "Inspect", fontSize = 15.sp)
            }
            Button(
                onClick = onBuild,
                enabled = !isPaused && blocker == null,
            ) {
                Text(text = "Build", fontSize = 15.sp)
            }
        }
    }
}

@Composable
fun SettlementCommandPanel(
    state: AfterlightUiState,
    onAction: (GameAction) -> Unit,
    onSelectTab: (CommandTab) -> Unit,
    onTogglePause: () -> Unit,
    onRecenter: () -> Unit,
    onDismissOnboarding: () -> Unit,
    onRestart: () -> Unit,
) {
    val s = state.settlement
    Column(
        modifier = Modifier
            .width(960.dp)
            .clip(RoundedCornerShape(24.dp))
            .backgroundMaterial(enable = true, style = Material.Regular)
            .background(PanelBg)
            .padding(22.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        if (state.showOnboarding) {
            OnboardingBanner(onDismiss = onDismissOnboarding)
        }

        if (s.outcome != Outcome.PLAYING) {
            CampaignEndingPanel(settlement = s, onRestart = onRestart)
        } else if (s.crisis != null) {
            CrisisDecisionPanel(
                crisis = s.crisis,
                settlement = s,
                isPaused = state.isPaused,
                onResolve = { choice -> onAction(GameAction.ResolveCrisis(choice)) },
            )
        } else {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    TabButton("Gather", state.activeTab == CommandTab.GATHER) { onSelectTab(CommandTab.GATHER) }
                    TabButton("Build", state.activeTab == CommandTab.BUILD) { onSelectTab(CommandTab.BUILD) }
                    TabButton("Crews", state.activeTab == CommandTab.CREWS) { onSelectTab(CommandTab.CREWS) }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Button(onClick = onTogglePause) {
                        Text(text = if (state.isPaused) "Resume" else "Pause", fontSize = 15.sp)
                    }
                    Button(onClick = onRecenter) {
                        Text(text = "Recenter", fontSize = 15.sp)
                    }
                    Button(onClick = onRestart) {
                        Text(text = "Restart", fontSize = 15.sp)
                    }
                }
            }

            when (state.activeTab) {
                CommandTab.GATHER -> GatherSection(s, state.isPaused, onAction)
                CommandTab.BUILD -> BuildSection(s, state.isPaused, onAction)
                CommandTab.CREWS -> CrewSection(s, state.isPaused, onAction)
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(text = state.feedbackMessage, fontSize = 15.sp, color = Muted)
                Button(
                    onClick = { onAction(GameAction.AdvanceDay) },
                    enabled = !state.isPaused && AfterlightSimulation.canAdvanceDay(s),
                ) {
                    Text(
                        text = if (s.actionPoints > 0) "Advance Day (${s.actionPoints} AP left)" else "Advance to Day ${s.day + 1}",
                        fontSize = 16.sp,
                    )
                }
            }
        }
    }
}

@Composable
private fun OnboardingBanner(onDismiss: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(Color(0xAA164E63))
            .padding(horizontal = 16.dp, vertical = 12.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.width(720.dp)) {
            Text(text = "Seated Valley Controls · Offline MVP", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Teal)
            Text(
                text = "Use gaze, pointer, or controller buttons to gather, build Shelter / Water Collector / Farm, assign crews, and survive 10 days.",
                fontSize = 14.sp,
                color = Color.White,
            )
        }
        Button(onClick = onDismiss) {
            Text(text = "Begin", fontSize = 14.sp)
        }
    }
}

@Composable
private fun TabButton(label: String, active: Boolean, onClick: () -> Unit) {
    Button(onClick = onClick) {
        Text(
            text = if (active) "• $label" else label,
            fontSize = 16.sp,
            fontWeight = if (active) FontWeight.Bold else FontWeight.Normal,
        )
    }
}

@Composable
private fun GatherSection(s: Settlement, isPaused: Boolean, onAction: (GameAction) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Resource.entries.forEach { res ->
            val gain = AfterlightSimulation.gatherYield(s, res)
            Button(
                onClick = { onAction(GameAction.Gather(res)) },
                enabled = !isPaused && s.actionPoints >= AfterlightSimulation.GATHER_ACTION_COST,
            ) {
                Text(text = "+$gain ${res.name}", fontSize = 15.sp)
            }
        }
    }
}

@Composable
private fun BuildSection(s: Settlement, isPaused: Boolean, onAction: (GameAction) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Building.entries.forEach { b ->
            val cost = AfterlightSimulation.buildCost(b).entries.joinToString(" · ") { (r, n) -> "$n ${r.name}" }
            val blocker = AfterlightSimulation.buildBlocker(s, b)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(CardBg)
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(text = "${b.name}  (built: ${s.buildingCount(b)})", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    Text(text = "Requires: $cost · 2 AP · 1+ Builder", fontSize = 13.sp, color = Muted)
                }
                Button(
                    onClick = { onAction(GameAction.Build(b)) },
                    enabled = !isPaused && blocker == null,
                ) {
                    Text(text = blocker ?: "Construct", fontSize = 14.sp)
                }
            }
        }
    }
}

@Composable
private fun CrewSection(s: Settlement, isPaused: Boolean, onAction: (GameAction) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(
            text = "Assigned Crew Total: ${s.crews.total} / ${s.population}",
            fontSize = 15.sp,
            fontWeight = FontWeight.Bold,
            color = Teal,
        )
        CrewRole.entries.forEach { role ->
            val count = s.crews.count(role)
            val effect = when (role) {
                CrewRole.GATHERER -> "+1 Water/day & +1 Wood/day; improves Wood/Water gather"
                CrewRole.BUILDER -> "1+ needed to construct; improves Stone gather"
                CrewRole.GROWER -> "+2 Food/day; improves Food gather"
            }
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(CardBg)
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(text = "${role.name}: $count", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    Text(text = effect, fontSize = 13.sp, color = Muted)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { onAction(GameAction.AssignCrew(role, count - 1)) },
                        enabled = !isPaused && count > 0,
                    ) { Text(text = "−", fontSize = 18.sp) }
                    Button(
                        onClick = { onAction(GameAction.AssignCrew(role, count + 1)) },
                        enabled = !isPaused && count < s.population,
                    ) { Text(text = "+", fontSize = 18.sp) }
                }
            }
        }
    }
}

@Composable
private fun CrisisDecisionPanel(
    crisis: Crisis,
    settlement: Settlement,
    isPaused: Boolean,
    onResolve: (Int) -> Unit,
) {
    val isDrought = crisis == Crisis.DROUGHT
    val title = if (isDrought) "CRISIS: Valley Drought" else "CRISIS: Food Shortage"
    val spendOk = if (isDrought) settlement.inventory.water >= 3 else settlement.inventory.food >= 3
    val optionZero = if (isDrought) "Release 3 WATER (+2 Hope)" else "Open 3 FOOD rations (+2 Hope)"
    val optionOne = if (isDrought) "Conserve Water (−12 Health, −5 Hope)" else "Stretch Rations (−10 Health, −6 Hope)"

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(Color(0xAA451A03))
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(text = title, fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Amber)
        Text(
            text = "Choose how the settlement responds before the next day can begin.",
            fontSize = 15.sp,
            color = Color.White,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            Button(onClick = { onResolve(0) }, enabled = !isPaused && spendOk) {
                Text(text = optionZero, fontSize = 15.sp)
            }
            Button(onClick = { onResolve(1) }, enabled = !isPaused) {
                Text(text = optionOne, fontSize = 15.sp)
            }
        }
        if (!spendOk) {
            Text(
                text = "Not enough reserves for option 1. Choose conservation to continue.",
                fontSize = 14.sp,
                color = Rose,
            )
        }
    }
}

@Composable
private fun CampaignEndingPanel(settlement: Settlement, onRestart: () -> Unit) {
    val summary = when (settlement.outcome) {
        Outcome.FLOURISHING -> "The valley lives again. Clean water, steady food, and shelter anchor a thriving settlement."
        Outcome.FRAGILE -> "Survivors reached Day 10, but shelter or stability remains fragile. Try rebuilding earlier."
        Outcome.COLLAPSE -> "Vital reserves collapsed before stability returned. Balance water, food, and crews."
        Outcome.PLAYING -> ""
    }
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(Color(0xAA1E293B))
            .padding(22.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text(
            text = "CAMPAIGN COMPLETE: ${settlement.outcome}",
            fontSize = 24.sp,
            fontWeight = FontWeight.Bold,
            color = if (settlement.outcome == Outcome.FLOURISHING) Teal else Amber,
        )
        Text(text = summary, fontSize = 16.sp, color = Color.White)
        Text(
            text = "Day ${settlement.day} · Health ${settlement.health} · Hope ${settlement.hope} · " +
                "Shelter ${settlement.buildingCount(Building.SHELTER)} · " +
                "Collector ${settlement.buildingCount(Building.WATER_COLLECTOR)} · " +
                "Farm ${settlement.buildingCount(Building.FARM)}",
            fontSize = 15.sp,
            color = Muted,
        )
        Spacer(modifier = Modifier.height(6.dp))
        Button(onClick = onRestart) {
            Text(text = "Play Again", fontSize = 18.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
fun SettlementLogPanel(settlement: Settlement) {
    Column(
        modifier = Modifier
            .width(360.dp)
            .clip(RoundedCornerShape(20.dp))
            .backgroundMaterial(enable = true, style = Material.Regular)
            .background(PanelBg)
            .padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text(text = "CHRONICLE", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Teal)
        settlement.log.takeLast(6).reversed().forEach { entry ->
            Text(text = "• $entry", fontSize = 13.sp, color = Muted)
        }
    }
}
