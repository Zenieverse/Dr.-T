package com.zenieverse.afterlightxr.content

import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.pico.spatial.core.ecs.Entity
import com.pico.spatial.core.ecs.TransformComponent
import com.pico.spatial.core.math.EulerAngles
import com.pico.spatial.core.math.Vector3
import com.pico.spatial.ui.foundation.content.SpatialView
import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.GameAction
import com.zenieverse.afterlightxr.spatial.ValleySceneController
import com.zenieverse.afterlightxr.spatial.ValleySpatialLayout
import com.zenieverse.afterlightxr.state.AfterlightSessionState
import com.zenieverse.afterlightxr.ui.SettlementCommandPanel
import com.zenieverse.afterlightxr.ui.SettlementHudPanel
import com.zenieverse.afterlightxr.ui.SettlementLogPanel
import com.zenieverse.afterlightxr.ui.SettlementSiteCard
import com.zenieverse.afterlightxr.ui.ValleyHorizonPanel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val ATTACHMENT_HUD = "afterlight_hud"
private const val ATTACHMENT_COMMAND = "afterlight_command"
private const val ATTACHMENT_HORIZON = "afterlight_horizon"
private const val ATTACHMENT_LOG = "afterlight_log"
private const val ATTACHMENT_SITE_SHELTER = "afterlight_site_shelter"
private const val ATTACHMENT_SITE_WATER = "afterlight_site_water"
private const val ATTACHMENT_SITE_FARM = "afterlight_site_farm"

@Composable
fun HomeStage() {
    val session = remember { AfterlightSessionState() }
    val uiState by session.uiState.collectAsState()
    val sceneController = remember { ValleySceneController() }

    DisposableEffect(sceneController) {
        onDispose { sceneController.dispose() }
    }

    SpatialView(
        modifier = Modifier.size(2200.dp, 1400.dp),
        initial = { content, attachments ->
            // Keep a dedicated scene root: the loaded GLB is its child, allowing the
            // controller to resolve and update named model nodes without reparenting
            // an entity to itself. The fallback preserves all seven playable panels.
            val valleyRoot = Entity()
            sceneController.attachRoot(valleyRoot)

            val valleyModel = runCatching {
                withContext(Dispatchers.IO) { Entity.load("asset://afterlight_valley.glb") }
            }.onFailure {
                android.util.Log.e("AfterlightXR", "Valley GLB load failed; panels remain available", it)
            }.getOrNull()

            if (valleyModel != null) {
                sceneController.attachLoadedValleyModel(valleyModel)
                content.addEntity(valleyRoot)
            } else {
                // Keep the empty root out of the scene when the model is unavailable.
                sceneController.dispose()
            }

            attachments.entity(ATTACHMENT_HORIZON)?.let { entity ->
                sceneController.registerAnchor(entity, ValleySpatialLayout.HORIZON_BACKDROP_POSITION)
                content.addEntity(entity)
            }
            attachments.entity(ATTACHMENT_HUD)?.let { entity ->
                sceneController.registerAnchor(entity, ValleySpatialLayout.HUD_POSITION)
                content.addEntity(entity)
            }
            attachments.entity(ATTACHMENT_COMMAND)?.let { entity ->
                sceneController.registerAnchor(entity, ValleySpatialLayout.COMMAND_PANEL_POSITION, ValleySpatialLayout.COMMAND_PANEL_TILT)
                content.addEntity(entity)
            }
            attachments.entity(ATTACHMENT_LOG)?.let { entity ->
                sceneController.registerAnchor(entity, ValleySpatialLayout.SIDE_PANEL_LOG_POSITION, ValleySpatialLayout.SIDE_PANEL_LOG_TILT)
                content.addEntity(entity)
            }
            listOf(
                ATTACHMENT_SITE_SHELTER to Building.SHELTER,
                ATTACHMENT_SITE_WATER to Building.WATER_COLLECTOR,
                ATTACHMENT_SITE_FARM to Building.FARM,
            ).forEach { (id, building) ->
                attachments.entity(id)?.let { entity ->
                    sceneController.registerAnchor(entity, ValleySpatialLayout.sitePosition(building), ValleySpatialLayout.siteTilt(building))
                    content.addEntity(entity)
                }
            }
            sceneController.sync(uiState.settlement, uiState.recenterRevision)
        },
        update = { _, _ -> sceneController.sync(uiState.settlement, uiState.recenterRevision) },
        attachments = {
            AttachmentPanel(id = ATTACHMENT_HORIZON) { ValleyHorizonPanel(settlement = uiState.settlement) }
            AttachmentPanel(id = ATTACHMENT_HUD) { SettlementHudPanel(settlement = uiState.settlement, isPaused = uiState.isPaused) }
            AttachmentPanel(id = ATTACHMENT_COMMAND) {
                SettlementCommandPanel(
                    state = uiState, onAction = session::dispatch, onSelectTab = session::selectTab,
                    onTogglePause = session::togglePause, onRecenter = session::recenterValley,
                    onDismissOnboarding = session::dismissOnboarding, onRestart = session::restart,
                )
            }
            AttachmentPanel(id = ATTACHMENT_LOG) { SettlementLogPanel(settlement = uiState.settlement) }
            AttachmentPanel(id = ATTACHMENT_SITE_SHELTER) {
                SettlementSiteCard(building = Building.SHELTER, settlement = uiState.settlement,
                    isSelected = uiState.selectedSite == Building.SHELTER, isPaused = uiState.isPaused,
                    onSelect = { session.selectSite(Building.SHELTER) },
                    onBuild = { session.dispatch(GameAction.Build(Building.SHELTER)) })
            }
            AttachmentPanel(id = ATTACHMENT_SITE_WATER) {
                SettlementSiteCard(building = Building.WATER_COLLECTOR, settlement = uiState.settlement,
                    isSelected = uiState.selectedSite == Building.WATER_COLLECTOR, isPaused = uiState.isPaused,
                    onSelect = { session.selectSite(Building.WATER_COLLECTOR) },
                    onBuild = { session.dispatch(GameAction.Build(Building.WATER_COLLECTOR)) })
            }
            AttachmentPanel(id = ATTACHMENT_SITE_FARM) {
                SettlementSiteCard(building = Building.FARM, settlement = uiState.settlement,
                    isSelected = uiState.selectedSite == Building.FARM, isPaused = uiState.isPaused,
                    onSelect = { session.selectSite(Building.FARM) },
                    onBuild = { session.dispatch(GameAction.Build(Building.FARM)) })
            }
        },
    )
}
