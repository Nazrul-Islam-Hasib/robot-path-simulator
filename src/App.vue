<script setup lang="ts">
import Header from './presentation/components/layout/Header.vue';
import Sidebar from './presentation/components/layout/DashboardSidebar.vue';
import CanvasView from './presentation/components/simulation/CanvasView.vue';
import TelemetryOverview from "@/presentation/components/simulation/TelemetryOverview.vue";
import { useSimulationStore } from './store/useSimulationStore';

const store = useSimulationStore();
</script>
<template>
  <v-app>
    <Header />

    <v-main>
      <v-container fluid class="fill-height">
        <v-row align="center" justify="center">
          <v-col cols="12" md="4" lg="3">
            <Sidebar />
          </v-col>
          <v-col cols="12" md="8" lg="9">
            <CanvasView
              style="max-width: 1200px; height: 500px"
              class="mx-auto"
            />
            <TelemetryOverview
              v-if="store.metrics"
              class="mt-4 mx-auto"
              style="max-width: 1200px"
            />
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<style>
html,
body {
  height: 100%;
  margin: 0;
  overflow-y: auto;
}
#app {
  height: 100%;
}
</style>
