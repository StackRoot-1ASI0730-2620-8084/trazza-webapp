<script setup>
import {computed, onBeforeUnmount, onMounted, ref, watch} from "vue";
import {useI18n} from "vue-i18n";
import useExecutionStore from "../../application/execution.store.js";
import RouteMap from "../../../shared/presentation/components/route-map.vue";
import {useErrorHandler} from "../../../shared/presentation/composables/use-error-handler.js";

/**
 * GPS simulator for demos: walks the planned stops of a trip on the road and sends each point as the phone or the IoT device.
 */
const DEVIATION_DEGREES = 0.027;
const { t } = useI18n();
const store = useExecutionStore();
const { showError } = useErrorHandler();

const tripId = ref(null);
const source = ref('IOT');
const intervalSeconds = ref(3);
const stepsPerLeg = ref(20);
const deviate = ref(false);
const running = ref(false);
const track = ref([]);
const alerts = ref([]);
const log = ref([]);
let timer = null;
let path = [];
let index = 0;

const sourceOptions = computed(() => [
  { value: 'IOT', label: t('gps-simulator.sources.iot') },
  { value: 'PHONE', label: t('gps-simulator.sources.phone') }
]);
const trips = computed(() => store.state.trips.filter(trip => trip.canTrack));
const trip = computed(() => trips.value.find(item => item.id === tripId.value) ?? null);
const stops = computed(() => trip.value ? [
  { label: t('fields.origin'), ...trip.value.origin, color: '#64748b' },
  { label: t('fields.pickup'), ...trip.value.pickup, color: '#0037b0' },
  { label: t('fields.delivery'), ...trip.value.delivery, color: '#16a34a' },
  { label: t('fields.destination'), ...trip.value.destination, color: '#64748b' }
] : []);

const addLog = (text, isAlert = false) => {
  log.value = [{ id: Date.now() + Math.random(), time: new Date().toLocaleTimeString(), text, isAlert }, ...log.value].slice(0, 50);
};

const interpolate = (points, steps) => {
  const result = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    for (let step = 0; step < steps; step++) {
      const ratio = step / steps;
      result.push([a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio]);
    }
  }
  result.push(points[points.length - 1]);
  return result;
};

const loadTrips = async () => {
  try {
    await store.fetchTrips();
    if (!trip.value) tripId.value = trips.value[0]?.id ?? null;
  } catch (error) {
    showError(error);
  }
};

const loadTrack = async () => {
  if (!tripId.value) return;
  try {
    [track.value, alerts.value] = await Promise.all([store.listTrackingPoints(tripId.value), store.listAlerts(tripId.value)]);
  } catch (error) {
    showError(error);
  }
};

const stop = (message) => {
  clearInterval(timer);
  timer = null;
  running.value = false;
  if (message) addLog(message);
};

const sendNext = async () => {
  if (index >= path.length) return stop(t('gps-simulator.arrived'));
  let [latitude, longitude] = path[index++];
  if (deviate.value) latitude += DEVIATION_DEGREES;
  try {
    const result = await store.recordTrackingPoint(tripId.value, {
      latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)),
      speedKmh: 35 + Math.round(Math.random() * 20), source: source.value
    });
    track.value = [...track.value, result.point];
    addLog(t('gps-simulator.point-sent', { index, total: path.length }));
    if (result.alert) {
      alerts.value = [result.alert, ...alerts.value];
      addLog(t('gps-simulator.alert', { km: result.alert.deviationKm }), true);
    }
  } catch (error) {
    showError(error);
    stop();
  }
};

const start = () => {
  if (!trip.value) return;
  const points = stops.value.map(item => [item.latitude, item.longitude]);
  path = interpolate(points, Math.min(Math.max(Number(stepsPerLeg.value) || 20, 2), 200));
  index = 0;
  running.value = true;
  addLog(t('gps-simulator.started', { total: path.length }));
  timer = setInterval(sendNext, Math.min(Math.max(Number(intervalSeconds.value) || 3, 1), 60) * 1000);
};

watch(tripId, () => {
  stop();
  track.value = [];
  alerts.value = [];
  loadTrack();
});
onMounted(loadTrips);
onBeforeUnmount(() => stop());
</script>

<template>
  <div class="trazza-page">
    <div class="trazza-page-header mb-4">
      <h1>{{ t('gps-simulator.title') }}</h1>
      <p>{{ t('gps-simulator.subtitle') }}</p>
    </div>
    <div class="grid">
      <div class="col-12 lg:col-4">
        <div class="trazza-panel flex flex-column gap-3">
          <div v-if="!trips.length" class="text-sm trazza-muted">{{ t('gps-simulator.empty') }}</div>
          <div class="flex flex-column gap-2">
            <label for="simulator-trip" class="trazza-label">{{ t('gps-simulator.trip') }}</label>
            <pv-select input-id="simulator-trip" v-model="tripId" :options="trips" option-label="label" option-value="id"
                       :disabled="running || !trips.length" :placeholder="t('gps-simulator.trip')"/>
          </div>
          <div class="flex flex-column gap-2">
            <label for="simulator-source" class="trazza-label">{{ t('gps-simulator.source') }}</label>
            <pv-select input-id="simulator-source" v-model="source" :options="sourceOptions" option-label="label" option-value="value" :disabled="running"/>
          </div>
          <div class="flex gap-2">
            <div class="flex flex-column gap-2 flex-1">
              <label for="simulator-interval" class="trazza-label">{{ t('gps-simulator.interval') }}</label>
              <pv-input-number input-id="simulator-interval" v-model="intervalSeconds" :min="1" :max="60" :disabled="running"/>
            </div>
            <div class="flex flex-column gap-2 flex-1">
              <label for="simulator-steps" class="trazza-label">{{ t('gps-simulator.steps') }}</label>
              <pv-input-number input-id="simulator-steps" v-model="stepsPerLeg" :min="2" :max="200" :disabled="running"/>
            </div>
          </div>
          <div class="flex align-items-center gap-2">
            <pv-checkbox input-id="simulator-deviate" v-model="deviate" binary/>
            <label for="simulator-deviate">{{ t('gps-simulator.deviate') }}</label>
          </div>
          <div class="flex flex-wrap gap-2">
            <pv-button v-if="!running" :label="t('gps-simulator.start')" icon="pi pi-play" :disabled="!trip" @click="start"/>
            <pv-button v-else :label="t('gps-simulator.stop')" icon="pi pi-stop" severity="danger" @click="stop(t('gps-simulator.stopped'))"/>
            <pv-button :label="t('gps-simulator.reload')" icon="pi pi-refresh" severity="secondary" outlined :disabled="running" @click="loadTrips"/>
          </div>
          <div class="simulator-log text-xs">
            <div v-for="line in log" :key="line.id" :class="{ 'text-red-600': line.isAlert }">{{ line.time }} · {{ line.text }}</div>
          </div>
        </div>
      </div>
      <div class="col-12 lg:col-8">
        <div class="trazza-panel"><route-map :stops="stops" :track="track" :alerts="alerts" height="32rem"/></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.simulator-log {
  max-height: 12rem;
  overflow-y: auto;
  font-family: monospace;
}
</style>
