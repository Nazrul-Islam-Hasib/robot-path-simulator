<script setup lang="ts">
import VelocityChart from '../charts/VelocityChart.vue';
import CurvatureChart from '../charts/CurvatureChart.vue';
import CleaningEfficiencyChart from '../charts/CleaningEfficiencyChart.vue';

</script>

<template>
  <v-card class="pa-4" variant="outlined">
    <div class="text-h6 mb-4">Sync Telemetry</div>
    <v-row>
      <v-col cols="12" md="4">
        <v-card variant="text" density="compact">
          <div class="text-subtitle-2 mb-2 text-center">Velocity Profile</div>
          <VelocityChart />
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card variant="text" density="compact">
          <div class="text-subtitle-2 mb-2 text-center">Curvature Analysis</div>
          <CurvatureChart />
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card variant="text" density="compact">
          <div class="text-subtitle-2 mb-2 text-center">Cleaning Efficiency</div>
          <CleaningEfficiencyChart />
        </v-card>
      </v-col>
    </v-row>
  </v-card>
</template>

<style scoped>
/* Ensure charts have enough space */
.v-card {
  overflow: hidden;
}
</style>
