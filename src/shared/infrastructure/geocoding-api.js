/**
 * Free geocoding with OpenStreetMap Nominatim. Its usage policy allows at most one request per second
 * and no autocomplete, so the app only searches when the user asks for it.
 * @see https://operations.osmfoundation.org/policies/nominatim/
 */
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const LIMA_VIEWBOX = '-77.25,-11.75,-76.75,-12.35';
const MIN_INTERVAL_MS = 1000;
let lastRequestAt = 0;

const request = async (path, params, language) => {
    const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
    lastRequestAt = Date.now();
    const query = new URLSearchParams({ format: 'jsonv2', ...params, 'accept-language': `${language},${language.split('-')[0]}` });
    const response = await fetch(`${NOMINATIM_URL}${path}?${query}`).catch(() => null);
    if (!response?.ok) throw new Error('errors.geocoding-failed');
    return response.json();
};

export const geocodingApi = {
    /**
     * @param {string} address - Free text address.
     * @param {string} language - UI language.
     * @returns {Promise<?{address: string, latitude: number, longitude: number}>} Best match in Peru, preferring Lima.
     */
    async search(address, language = 'es-419') {
        const results = await request('/search', { q: address, countrycodes: 'pe', viewbox: LIMA_VIEWBOX, limit: '1' }, language);
        if (!results.length) return null;
        const [best] = results;
        return { address: best.display_name, latitude: Number(Number(best.lat).toFixed(6)), longitude: Number(Number(best.lon).toFixed(6)) };
    },

    /**
     * @returns {Promise<?string>} Readable address of a point.
     */
    async reverse(latitude, longitude, language = 'es-419') {
        const result = await request('/reverse', { lat: String(latitude), lon: String(longitude), zoom: '18' }, language);
        return result?.display_name ?? null;
    }
};
