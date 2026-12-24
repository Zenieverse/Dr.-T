package com.zenieverse.afterlightxr.state

import com.zenieverse.afterlightxr.simulation.AfterlightSimulation
import com.zenieverse.afterlightxr.simulation.Building
import com.zenieverse.afterlightxr.simulation.GameAction
import com.zenieverse.afterlightxr.simulation.Outcome
import com.zenieverse.afterlightxr.simulation.Settlement
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class CommandTab {
    GATHER,
    BUILD,
    CREWS,
}

data class AfterlightUiState(
    val settlement: Settlement = AfterlightSimulation.initial(),
    val activeTab: CommandTab = CommandTab.GATHER,
    val selectedSite: Building? = null,
    val isPaused: Boolean = false,
    val showOnboarding: Boolean = true,
    val recenterRevision: Int = 0,
    val feedbackMessage: String = "Survey the valley, gather resources, and rebuild before Day 10.",
)

/**
 * Lifecycle-safe session state container.
 * Delegates every game rule, cost check, crew invariant, crisis outcome, and ending calculation
 * directly to the authoritative deterministic [AfterlightSimulation].
 */
class AfterlightSessionState(
    initialSettlement: Settlement = AfterlightSimulation.initial(),
) {
    private val _uiState = MutableStateFlow(AfterlightUiState(settlement = initialSettlement))
    val uiState: StateFlow<AfterlightUiState> = _uiState.asStateFlow()

    val current: AfterlightUiState get() = _uiState.value

    fun dispatch(action: GameAction) {
        val snapshot = _uiState.value
        if (snapshot.isPaused) {
            _uiState.value = snapshot.copy(feedbackMessage = "Simulation paused. Resume to continue.")
            return
        }
        if (snapshot.settlement.outcome != Outcome.PLAYING) {
            _uiState.value = snapshot.copy(feedbackMessage = "Campaign finished (${snapshot.settlement.outcome}). Restart to play again.")
            return
        }

        val updated = AfterlightSimulation.apply(snapshot.settlement, action)
        val changed = updated != snapshot.settlement
        val feedback = if (changed) {
            updated.log.lastOrNull() ?: "Action applied."
        } else {
            describeRejection(snapshot.settlement, action)
        }
        _uiState.value = snapshot.copy(
            settlement = updated,
            feedbackMessage = feedback,
        )
    }

    fun selectTab(tab: CommandTab) {
        _uiState.value = _uiState.value.copy(activeTab = tab)
    }

    fun selectSite(building: Building?) {
        val snapshot = _uiState.value
        _uiState.value = snapshot.copy(
            selectedSite = building,
            activeTab = if (building != null) CommandTab.BUILD else snapshot.activeTab,
        )
    }

    fun togglePause() {
        val snapshot = _uiState.value
        val nextPaused = !snapshot.isPaused
        _uiState.value = snapshot.copy(
            isPaused = nextPaused,
            feedbackMessage = if (nextPaused) "Paused. Select Resume to continue." else "Resumed.",
        )
    }

    fun dismissOnboarding() {
        _uiState.value = _uiState.value.copy(showOnboarding = false)
    }

    fun recenterValley() {
        val snapshot = _uiState.value
        _uiState.value = snapshot.copy(
            recenterRevision = snapshot.recenterRevision + 1,
            feedbackMessage = "Valley arc recentered at a comfortable viewing distance.",
        )
    }

    fun restart() {
        _uiState.value = AfterlightUiState(
            settlement = AfterlightSimulation.initial(),
            showOnboarding = false,
            recenterRevision = _uiState.value.recenterRevision + 1,
            feedbackMessage = "New 10-day campaign started.",
        )
    }

    private fun describeRejection(s: Settlement, action: GameAction): String = when (action) {
        is GameAction.Gather ->
            if (s.actionPoints < AfterlightSimulation.GATHER_ACTION_COST) {
                "No action points left. Resolve any active crisis and advance the day."
            } else {
                "Cannot gather ${action.resource} right now."
            }
        is GameAction.Build ->
            AfterlightSimulation.buildBlocker(s, action.building) ?: "Cannot build ${action.building} right now."
        is GameAction.AssignCrew ->
            "Invalid crew allocation. Total crew must remain ${s.population} with no negative roles."
        is GameAction.ResolveCrisis ->
            if (s.crisis == null) "No active crisis." else "Cannot afford that crisis option. Choose the alternative."
        GameAction.AdvanceDay ->
            when {
                s.crisis != null -> "Resolve the active ${s.crisis} crisis before advancing."
                s.actionPoints > 0 -> "Spend remaining ${s.actionPoints} AP before advancing the day."
                else -> "Cannot advance day."
            }
    }
}
