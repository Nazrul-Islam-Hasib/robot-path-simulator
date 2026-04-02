<script setup lang="ts">
import { useSimulationStore } from '@/store/useSimulationStore';

const store = useSimulationStore();

/**
 * Handles the file change event and triggers upload in store.
 * @param {Event} event - The file input change event.
 */
const handleFileChange = (event: Event): void => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) {
    store.handleFileUpload(file);
  }
};
</script>
<template>
  <div>
    <!-- Controls Section -->
    <v-card class="pa-4 mb-4" title="Controls">
      <v-switch
        v-model="store.useDummySource"
        :label="store.useDummySource ? 'Use Dummy Data' : 'Use Uploaded Data'"
        color="primary"
        hide-details
        class="mb-4"
        inset
      ></v-switch>

      <div class="d-flex align-center text-center mb-4">
        <v-file-input
          v-if="!store.useDummySource"
          label="Upload JSON Path"
          accept=".json"
          prepend-icon="mdi-upload"
          variant="outlined"
          density="compact"
          hide-details
          class="mr-2"
          @change="handleFileChange"
        ></v-file-input>
        <v-btn
          v-else
          variant="flat"
          color="primary"
          block
          @click="store.loadDummyData"
        >
          Load Dummy Data
        </v-btn>
      </div>

      <v-alert v-if="store.error" type="error" density="compact" class="mb-4">
        {{ store.error }}
      </v-alert>

      <v-switch
        v-model="store.showPath"
        label="Show Path"
        color="primary"
        hide-details
        inset
      >
        <template v-slot:append>
          <v-tooltip location="right">
            <template v-slot:activator="{ props }">
              <v-icon
                v-bind="props"
                icon="mdi-help-circle-outline"
                size="small"
              ></v-icon>
            </template>
            <span>Displays the robot's trajectory color-coded by speed (Heatmap).</span>
          </v-tooltip>
        </template>
      </v-switch>
      <v-switch
        v-model="store.showCleaningArea"
        label="Show Cleaning Area"
        color="primary"
        hide-details
        inset
      >
        <template v-slot:append>
          <v-tooltip location="right">
            <template v-slot:activator="{ props }">
              <v-icon
                v-bind="props"
                icon="mdi-help-circle-outline"
                size="small"
              ></v-icon>
            </template>
            <span>Renders the solid semi-transparent blue area cleaned by the gadget.</span>
          </v-tooltip>
        </template>
      </v-switch>

      <v-switch
        v-model="store.showRobot"
        label="Show Robot"
        color="primary"
        hide-details
        inset
      >
        <template v-slot:append>
          <v-tooltip location="right">
            <template v-slot:activator="{ props }">
              <v-icon
                v-bind="props"
                icon="mdi-help-circle-outline"
                size="small"
              ></v-icon>
            </template>
            <span>Shows the robot's current position and heading.</span>
          </v-tooltip>
        </template>
      </v-switch>

      <div class="mt-4">
        <v-btn
          color="primary"
          :disabled="!store.hasData"
          class="mr-2"
          @click="store.startSimulation"
        >
          Simulate
        </v-btn>
        <v-btn variant="outlined" @click="store.resetSimulation">Reset</v-btn>
      </div>

      <v-progress-linear
        v-if="store.loading"
        indeterminate
        color="primary"
        class="mt-4"
      ></v-progress-linear>
    </v-card>

    <!-- Metrics Section -->
    <v-card v-if="store.metrics" class="pa-4" title="Metrics">
      <v-list density="compact">
        <v-list-item>
          <template v-slot:prepend>
            <v-tooltip location="left">
              <template v-slot:activator="{ props }">
                <v-icon v-bind="props" icon="mdi-ruler"></v-icon>
              </template>
              <span>The total distance the robot travels along the path.</span>
            </v-tooltip>
          </template>
          <v-list-item-title>Path Length</v-list-item-title>
          <v-list-item-subtitle>{{ store.metrics.length.toFixed(2) }} m</v-list-item-subtitle>
        </v-list-item>
        <v-list-item>
          <template v-slot:prepend>
            <v-tooltip location="left">
              <template v-slot:activator="{ props }">
                <v-icon v-bind="props" icon="mdi-clock-outline"></v-icon>
              </template>
              <span>The estimated time for the robot to complete the path.</span>
            </v-tooltip>
          </template>
          <v-list-item-title>Time</v-list-item-title>
          <v-list-item-subtitle>{{ store.metrics.traversalTime.toFixed(2) }} s</v-list-item-subtitle>
        </v-list-item>
        <v-list-item>
          <template v-slot:prepend>
            <v-tooltip location="left">
              <template v-slot:activator="{ props }">
                <v-icon v-bind="props" icon="mdi-vector-square"></v-icon>
              </template>
              <span>The total unique area covered by the cleaning gadget.</span>
            </v-tooltip>
          </template>
          <v-list-item-title>Cleaned Area</v-list-item-title>
          <v-list-item-subtitle>{{ store.metrics.cleanedArea.toFixed(2) }} m²</v-list-item-subtitle>
        </v-list-item>
      </v-list>
    </v-card>
  </div>
</template>
