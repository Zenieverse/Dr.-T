package com.zenieverse.afterlightxr.platform

import android.app.Application
import com.pico.spatial.ui.foundation.dsl.launch
import com.zenieverse.afterlightxr.mainApp

class SpatialApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        launch(::mainApp)
    }
}
