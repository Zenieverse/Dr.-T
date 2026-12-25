package com.zenieverse.afterlightxr.content

import android.util.Log
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.pico.spatial.core.ecs.Entity
import com.pico.spatial.ui.foundation.content.SpatialView
import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.GameAction
import com.zenieverse.afterlightxr.spatial.ValleyNodeNames
import com.zenieverse.afterlightxr.spatial.ValleySceneController
import com.zenieverse.afterlightxr.spatial.ValleySpatialLayout
import com.zenieverse.afterlightxr.state.AfterlightSessionState
import com.zenieverse.afterlightxr.ui.SettlementCommandPanel
import com.zenieverse.afterlightxr.ui.SettlementHudPanel
import com.zenieverse.afterlightxr.ui.SettlementLogPanel
import com.zenieverse.afterlightxr.ui.SettlementSiteCard
import com.zenieverse.afterlightxr.ui.ValleyHorizonPanel
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val TAG = "AfterlightHomeStage"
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
    val valleyRoot = remember { Entity() }

    // Load the original low-poly glTF 2.0 valley diorama asynchronously off the main thread.
    // On any load error, all seven Compose panels remain fully playable.
    LaunchedEffect(sceneController) {
        try {
            val loadedModel = withContext(Dispatchers.IO) {
                Entity.load(ValleyNodeNames.VALLEY_MODEL_URI)
            }
            if (sceneController.isDisposed) {
                loadedModel.takeIf { it.valid }?.destroy()
            } else {
                sceneController.attachLoadedValleyModel(loadedModel)
                val latest = session.current
                sceneController.sync(latest.settlement, latest.recenterRevision)
            }
        } catch (ce: CancellationException) {
            throw ce
        } catch (t: Throwable) {
            Log.w(TAG, "Unable to load ${ValleyNodeNames.VALLEY_MODEL_URI}; continuing with panel UI.", t)
        }
    }

    DisposableEffect(sceneController) {
        onDispose {
            sceneController.dispose()
        }
    }

    SpatialView(
        modifier = Modifier.size(2200.dp, 1400.dp),
        initial = { content, attachments ->
            sceneController.attachRoot(valleyRoot)
            content.addEntity(valleyRoot)

            attachments.entity(ATTACHMENT_HORIZON)?.let { entity ->
                sceneController.registerAnchor(entity, ValleySpatialLayout.HORIZON_BACKDROP_POSITION)
                content.addEntity(entity)
            }
            attachments.entity(ATTACHMENT_HUD)?.let { entity ->
                sceneController.registerAnchor(entity, ValleySpatialLayout.HUD_POSITION)
                content.addEntity(entity)
            }
            attachments.entity(ATTACHMENT_COMMAND)?.let { entity ->
                sceneController.registerAnchor(
                    entity,
                    ValleySpatialLayout.COMMAND_PANEL_POSITION,
                    ValleySpatialLayout.COMMAND_PANEL_TILT,
                )
                content.addEntity(entity)
            }
            attachments.entity(ATTACHMENT_LOG)?.let { entity ->
                sceneController.registerAnchor(
                    entity,
                    ValleySpatialLayout.SIDE_PANEL_LOG_POSITION,
                    ValleySpatialLayout.SIDE_PANEL_LOG_TILT,
                )
                content.addEntity(entity)
            }
            listOf(
                ATTACHMENT_SITE_SHELTER to Building.SHELTER,
                ATTACHMENT_SITE_WATER to Building.WATER_COLLECTOR,
                ATTACHMENT_SITE_FARM to Building.FARM,
            ).forEach { (id, building) ->
                attachments.entity(id)?.let { entity ->
                    sceneController.registerAnchor(
                        entity,
                        ValleySpatialLayout.sitePosition(building),
                        ValleySpatialLayout.siteTilt(building),
                    )
                    content.addEntity(entity)
                }
            }
            sceneController.sync(uiState.settlement, uiState.recenterRevision)
        },
        update = { _, _ ->
            sceneController.sync(uiState.settlement, uiState.recenterRevision)
        },
        attachments = {
            AttachmentPanel(id = ATTACHMENT_HORIZON) {
                ValleyHorizonPanel(settlement = uiState.settlement)
            }
            AttachmentPanel(id = ATTACHMENT_HUD) {
                SettlementHudPanel(
                    settlement = uiState.settlement,
                    isPaused = uiState.isPaused,
                )
            }
            AttachmentPanel(id = ATTACHMENT_COMMAND) {
                SettlementCommandPanel(
                    state = uiState,
                    onAction = session::dispatch,
                    onSelectTab = session::selectTab,
                    onTogglePause = session::togglePause,
                    onRecenter = session::recenterValley,
                    onDismissOnboarding = session::dismissOnboarding,
                    onRestart = session::restart,
                )
            }
            AttachmentPanel(id = ATTACHMENT_LOG) {
                SettlementLogPanel(settlement = uiState.settlement)
            }
            AttachmentPanel(id = ATTACHMENT_SITE_SHELTER) {
                SettlementSiteCard(
                    building = Building.SHELTER,
                    settlement = uiState.settlement,
                    isSelected = uiState.selectedSite == Building.SHELTER,
                    isPaused = uiState.isPaused,
                    onSelect = { session.selectSite(Building.SHELTER) },
                    onBuild = { session.dispatch(GameAction.Build(Building.SHELTER)) },
                )
            }
            AttachmentPanel(id = ATTACHMENT_SITE_WATER) {
                SettlementSiteCard(
                    building = Building.WATER_COLLECTOR,
                    settlement = uiState.settlement,
                    isSelected = uiState.selectedSite == Building.WATER_COLLECTOR,
                    isPaused = uiState.isPaused,
                    onSelect = { session.selectSite(Building.WATER_COLLECTOR) },
                    onBuild = { session.dispatch(GameAction.Build(Building.WATER_COLLECTOR)) },
                )
            }
            AttachmentPanel(id = ATTACHMENT_SITE_FARM) {
                SettlementSiteCard(
                    building = Building.FARM,
                    settlement = uiState.settlement,
                    isSelected = uiState.selectedSite == Building.FARM,
                    isPaused = uiState.isPaused,
                    onSelect = { session.selectSite(Building.FARM) },
                    onBuild = { session.dispatch(GameAction.Build(Building.FARM)) },
                )
            }
        },
    )
}
