/**
 * Free street routing with the public OSRM demo server, meant for demos and tests rather than production traffic.
 * Results are cached per list of stops so the map does not ask again on every redraw.
 * @see https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server
 */
const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';
const cache = new Map();

export const routingApi = {
    /**
     * @param {Array<[number, number]>} points - Stops as [latitude, longitude], in order.
     * @returns {Promise<?Array<[number, number]>>} Street path as [latitude, longitude], or null when it cannot be routed.
     */
    async route(points) {
        if (points.length < 2) return null;
        const coordinates = points.map(([latitude, longitude]) => `${longitude},${latitude}`).join(';');
        if (!cache.has(coordinates)) {
            cache.set(coordinates, fetch(`${OSRM_URL}/${coordinates}?overview=full&geometries=geojson`)
                .then(response => response.ok ? response.json() : null)
                .then(data => data?.code === 'Ok'
                    ? data.routes[0].geometry.coordinates.map(([longitude, latitude]) => [latitude, longitude])
                    : null)
                .catch(() => null)
                .then(path => {
                    if (!path) cache.delete(coordinates);
                    return path;
                }));
        }
        return cache.get(coordinates);
    }
};
