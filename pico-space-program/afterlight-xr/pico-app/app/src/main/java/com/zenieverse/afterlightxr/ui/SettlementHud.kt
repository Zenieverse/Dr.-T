package com.zenieverse.afterlightxr.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import com.pico.spatial.ui.design.Text
import com.pico.spatial.ui.foundation.material.backgroundMaterial
import com.pico.spatial.ui.platform.Material
import com.zenieverse.afterlightxr.simulation.Crisis
import com.zenieverse.afterlightxr.simulation.Outcome
import com.zenieverse.afterlightxr.simulation.Resource
import com.zenieverse.afterlightxr.simulation.Settlement
import com.zenieverse.afterlightxr.spatial.ValleyAtmospherePalette

private val AccentTeal = Color(0xFF5EEAD4)
private val AccentAmber = Color(0xFFFCD34D)
private val AccentRose = Color(0xFFFDA4AF)
private val SurfaceSlate = Color(0xCC0F172A)
private val MutedText = Color(0xFFCBD5E1)

@Composable
fun SettlementHudPanel(
    settlement: Settlement,
    isPaused: Boolean,
) {
    val mood = ValleyAtmospherePalette.ambientTint(settlement)
    Column(
        modifier = Modifier
            .width(980.dp)
            .clip(RoundedCornerShape(24.dp))
            .backgroundMaterial(enable = true, style = Material.Regular)
            .background(SurfaceSlate)
            .padding(horizontal = 24.dp, vertical = 18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text(
                    text = "AFTERLIGHT: WORLDS REBORN",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                    color = AccentTeal,
                )
                Text(
                    text = "Day ${settlement.day} / 10  ·  ${mood.moodLabel}" +
                        if (isPaused) "  ·  PAUSED" else "",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                StatChip("POP", "${settlement.population}")
                StatChip("AP", "${settlement.actionPoints}/4")
                StatChip("HEALTH", "${settlement.health}")
                StatChip("HOPE", "${settlement.hope}")
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            ResourceTile("FOOD", settlement.inventory[Resource.FOOD], Color(0xFF86EFAC))
            ResourceTile("WATER", settlement.inventory[Resource.WATER], Color(0xFF7DD3FC))
            ResourceTile("WOOD", settlement.inventory[Resource.WOOD], Color(0xFFFDE68A))
            ResourceTile("STONE", settlement.inventory[Resource.STONE], Color(0xFFD6D3D1))
            ResourceTile("METAL", settlement.inventory[Resource.METAL], Color(0xFFC4B5FD))
        }

        val banner = when {
            settlement.outcome != Outcome.PLAYING ->
                "Campaign outcome: ${settlement.outcome} — review summary below or restart." to AccentTeal
            settlement.crisis == Crisis.DROUGHT ->
                "CRISIS: Drought — resolve in the command panel before advancing the day." to AccentAmber
            settlement.crisis == Crisis.FOOD_SHORTAGE ->
                "CRISIS: Food shortage — resolve in the command panel before advancing the day." to AccentAmber
            settlement.health < 45 || settlement.inventory.food == 0 || settlement.inventory.water == 0 ->
                "WARNING: Settlement supplies or health are critically low." to AccentRose
            else -> mood.description to MutedText
        }
        Spacer(modifier = Modifier.height(2.dp))
        Text(
            text = banner.first,
            fontSize = 16.sp,
            color = banner.second,
        )
    }
}

@Composable
private fun StatChip(label: String, value: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(text = label, fontSize = 12.sp, color = MutedText)
        Text(text = value, fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color.White)
    }
}

@Composable
private fun ResourceTile(label: String, amount: Int, accent: Color) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(14.dp))
            .background(Color(0x661E293B))
            .padding(horizontal = 18.dp, vertical = 10.dp),
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(text = label, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = accent)
            Text(text = "$amount", fontSize = 24.sp, fontWeight = FontWeight.Bold, color = Color.White)
        }
    }
}
