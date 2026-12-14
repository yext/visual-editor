import mapboxPackageJson from "mapbox-gl/package.json" with { type: "json" };

const baseUrl = `https://api.mapbox.com/mapbox-gl-js/v${mapboxPackageJson.version}/mapbox-gl`;

export const mapboxScriptUrl = `${baseUrl}.js`;
export const mapboxStylesheetUrl = `${baseUrl}.css`;
