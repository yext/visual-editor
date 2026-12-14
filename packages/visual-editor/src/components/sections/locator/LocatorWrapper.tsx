import { WithPuckProps } from "@puckeditor/core";
import {
  FilterSearchResponse,
  Matcher,
  NearFilterValue,
  provideHeadless,
  Result,
  SearchHeadlessProvider,
  SelectableStaticFilter,
  useSearchActions,
  useSearchState,
} from "@yext/search-headless-react";
import { useAnalytics } from "@yext/pages-components/core";
import {
  AnalyticsProvider,
  AppliedFilters,
  CardProps,
  Coordinate,
  executeSearch,
  FilterSearch,
  getUserLocation,
  MapMarkerOptions,
  OnDragHandler,
  OnSelectParams,
  Pagination,
  SearchI18nextProvider,
  useAnalytics as useSearchAnalytics,
  VerticalResults,
} from "@yext/search-ui-react/core";
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FaSlidersH } from "react-icons/fa";
import { useDocument } from "../../../hooks/useDocument.tsx";
import { usePreviewWindow } from "../../../hooks/usePreviewWindow.ts";
import { getViewport, useWindowWidth } from "../../../hooks/useViewport.ts";
import { resolveLocalizedAssetImage } from "../../../types/images.ts";
import {
  getPreferredDistanceUnit,
  toMeters,
  fromMeters,
} from "../../../utils/i18n/distance.ts";
import { resolveComponentData } from "../../../utils/resolveComponentData.tsx";
import {
  createSearchAnalyticsConfig,
  createSearchHeadlessConfig,
} from "../../../utils/searchHeadlessConfig.ts";
import { getThemeColorCssValue } from "../../../utils/colors.ts";
import { Button } from "../../atoms/button.tsx";
import { Body } from "../../atoms/body.tsx";
import { Heading } from "../../atoms/heading.tsx";
import {
  BROWSER_LANGUAGE,
  DISTANCE_UNITS,
  MILE,
  type DistanceUnit,
} from "./distanceUnits.ts";
import {
  DEFAULT_ENTITY_TYPE,
  LocatorEntityType,
  getLocatorEntityTypeSourceMap,
  isLocatorEntityType,
} from "../../../utils/locatorEntityTypes.ts";
import {
  DEFAULT_LOCATOR_RESULT_CARD_PROPS,
  Location,
  LocatorResultCard,
} from "./LocatorResultCard.tsx";
import type { LocatorProps } from "./Locator.tsx";
import {
  COUNTRY_CODE_FIELD,
  FilterModal,
  LOCATION_FIELD,
  buildEqualsLocationFilter,
  buildNearLocationFilterFromCoords,
  buildNearLocationFilterFromPrevious,
  deselectOpenNowFilters,
  HOURS_FIELD,
  updateRadiusInNearFiltersOnLocationField,
} from "./Filters.tsx";
import {
  areValidCoordinates,
  DEFAULT_RADIUS,
  getConfiguredMapCenterOrDefault,
  LocatorMap,
  LoadingMapPlaceholder,
  LocationStyleConfig,
  makiIconMap,
} from "./Map.tsx";
import {
  MobileLocatorResultsSection,
  ResultsCountSummary,
  RESULTS_LIMIT,
  SearchState,
  translateDistanceUnit,
} from "./Results.tsx";

export const INITIAL_LOCATION_KEY = "initialLocation";
const LOCATION_QUERY_KEY = "q";

const formatCoordinateQuery = (lat: number, lng: number, radius: number) =>
  `${lat},${lng},${radius}`;

const parseCoordinateQuery = (query: string) => {
  const parts = query.split(",");
  if (parts.length !== 3 || parts.some((part) => part.trim() === "")) {
    return;
  }
  const [lat, lng, radius] = parts.map(Number);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    !Number.isFinite(radius) ||
    !areValidCoordinates(lat, lng) ||
    radius <= 0
  ) {
    return;
  }
  return { lat, lng, radius };
};

const updateLocationQuery = (location: string) => {
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set(LOCATION_QUERY_KEY, location);
  nextUrl.searchParams.delete(INITIAL_LOCATION_KEY);
  if (nextUrl.href !== window.location.href) {
    window.history.pushState(window.history.state, "", nextUrl);
  }
};

export const LocatorWrapper = (props: WithPuckProps<LocatorProps>) => {
  const streamDocument = useDocument();
  const { searchAnalyticsConfig, searcher } = React.useMemo(() => {
    const searchHeadlessConfig = createSearchHeadlessConfig(
      streamDocument,
      props.puck.metadata?.experienceKeyEnvVar
    );
    if (searchHeadlessConfig === undefined) {
      return { searchAnalyticsConfig: undefined, searcher: undefined };
    }

    const searchAnalyticsConfig = createSearchAnalyticsConfig(streamDocument);
    return {
      searchAnalyticsConfig,
      searcher: provideHeadless(searchHeadlessConfig),
    };
  }, [streamDocument.id, streamDocument.locale]);

  if (searcher === undefined || searchAnalyticsConfig === undefined) {
    console.warn(
      "Could not create Locator component because Search Headless or Search Analytics config is undefined. Please check your environment variables."
    );
    return <></>;
  }

  searcher.setSessionTrackingEnabled(true);
  return (
    <SearchHeadlessProvider searcher={searcher}>
      <SearchI18nextProvider searcher={searcher}>
        <AnalyticsProvider {...searchAnalyticsConfig}>
          <LocatorInternal {...props} />
        </AnalyticsProvider>
      </SearchI18nextProvider>
    </SearchHeadlessProvider>
  );
};

const LocatorInternal = ({
  autoSearchOnMapMove = false,
  mapStyle,
  locationStyles,
  filters: {
    openNowButton,
    showDistanceOptions,
    accentColor,
    facetFields,
    keywordsDisplayName,
  },
  mapStartingLocation,
  defaultSearchRadius,
  resultCard: resultCardConfigs,
  distanceDisplay,
  showDistanceUnitToggle,
  defaultDistanceUnit,
  pageHeading,
}: LocatorProps) => {
  // Adds unified [enable|disable]YextAnalytics to the window for both Pages and Search
  // analytics. Typically used during consent banner implementation.
  const searchAnalytics = useSearchAnalytics();
  const pagesAnalytics = useAnalytics();
  useEffect(() => {
    (window as any).enableYextAnalytics = () => {
      searchAnalytics?.optIn();
      pagesAnalytics?.optIn();
    };
    (window as any).disableYextAnalytics = () => {
      searchAnalytics?.optOut();
      pagesAnalytics?.optOut();
    };

    return () => {
      delete (window as any).enableYextAnalytics;
      delete (window as any).disableYextAnalytics;
    };
  }, [searchAnalytics, pagesAnalytics]);

  const { t, i18n } = useTranslation();
  const previewWindow = usePreviewWindow();
  const windowWidth = useWindowWidth(previewWindow);
  const { isMobile } = getViewport(windowWidth);
  const preferredUnit = getPreferredDistanceUnit(i18n.language);
  const [distanceUnitOverride, setDistanceUnitOverride] =
    React.useState<DistanceUnit | null>(null);
  const configuredDistanceUnit =
    defaultDistanceUnit && defaultDistanceUnit !== BROWSER_LANGUAGE
      ? defaultDistanceUnit
      : preferredUnit;
  const distanceUnit = distanceUnitOverride ?? configuredDistanceUnit;
  React.useEffect(() => setDistanceUnitOverride(null), [defaultDistanceUnit]);
  // Puck emits 0 when its number field is cleared; only positive radii override Search.
  const configuredRadiusMeters =
    defaultSearchRadius?.value && defaultSearchRadius.value > 0
      ? toMeters(defaultSearchRadius.value, defaultSearchRadius.unit)
      : undefined;
  const defaultRadiusMeters =
    configuredRadiusMeters ?? toMeters(DEFAULT_RADIUS, distanceUnit);
  const initialDefaultRadiusMeters =
    configuredRadiusMeters ?? toMeters(DEFAULT_RADIUS, configuredDistanceUnit);
  const streamDocument = useDocument();
  const entityTypeSourceMap = getLocatorEntityTypeSourceMap(streamDocument);
  const entityTypes =
    Object.keys(entityTypeSourceMap).filter(isLocatorEntityType);
  const resultCount = useSearchState(
    (state) => state.vertical.resultsCount || 0
  );
  const searchResults = useSearchState(
    (state) => (state.vertical.results || []) as Result<Location>[]
  );
  // Manage browser forward/back button for location searches
  const [urlNavigationVersion, setUrlNavigationVersion] = React.useState(0);
  const [showCurrentLocationButton, setShowCurrentLocationButton] =
    React.useState(false);
  React.useEffect(() => {
    const handlePopState = () =>
      setUrlNavigationVersion((version) => version + 1);
    const controller = new AbortController();
    window.addEventListener("popstate", handlePopState, {
      signal: controller.signal,
    });
    return () => controller.abort();
  }, []);
  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).has(LOCATION_QUERY_KEY)) {
      setShowCurrentLocationButton(true);
    }
  }, [urlNavigationVersion]);

  const iframe =
    typeof document === "undefined"
      ? undefined
      : (document.getElementById("preview-frame") as HTMLIFrameElement);

  let mapboxApiKey = streamDocument._env?.YEXT_MAPBOX_API_KEY;
  if (
    iframe?.contentDocument &&
    streamDocument._env?.YEXT_EDIT_LAYOUT_MODE_MAPBOX_API_KEY
  ) {
    // If we are in the layout editor, use the non-URL-restricted Mapbox API key
    mapboxApiKey = streamDocument._env.YEXT_EDIT_LAYOUT_MODE_MAPBOX_API_KEY;
  }

  const [showSearchAreaButton, setShowSearchAreaButton] = React.useState(false);
  const [mapCenter, setMapCenter] = React.useState<Coordinate | undefined>();
  const [mapRadius, setMapRadius] = React.useState<number | undefined>();
  const mapSearchTimeout = React.useRef<ReturnType<typeof setTimeout>>();
  const cancelMapSearch = React.useCallback((): void => {
    clearTimeout(mapSearchTimeout.current);
    mapSearchTimeout.current = undefined;
  }, []);
  /** Explicit filter radius selected by the user, in meters */
  const [selectedDistanceMeters, setSelectedDistanceMeters] = React.useState<
    number | null
  >(null);
  const [selectedDistanceOption, setSelectedDistanceOption] = React.useState<
    number | null
  >(null);
  const currentDistanceSelection = React.useRef({
    selectedDistanceOption,
    distanceUnit,
  });
  currentDistanceSelection.current = { selectedDistanceOption, distanceUnit };
  const previousDistanceUnit = React.useRef(distanceUnit);
  /** Radius of the current location filter before a distance option is applied */
  const baseFilterRadius = React.useRef<number | null>(null);
  /** Minimum accuracy for a base radius derived from the default unit; null for independent radii. */
  const automaticBaseRadiusAccuracy = React.useRef<number | null>(null);

  const handleDrag: OnDragHandler = (center, bounds) => {
    setMapCenter({
      latitude: center.latitude,
      longitude: center.longitude,
    });
    setMapRadius(center.distanceTo(bounds.getNorthEast()));
    setShowSearchAreaButton(true);
    cancelMapSearch();
    if (autoSearchOnMapMove && mapEnabled) {
      mapSearchTimeout.current = setTimeout((): void => {
        mapSearchTimeout.current = undefined;
        searchMapArea.current();
      }, 500);
    }
  };

  const [isOpenNowSelected, setIsOpenNowSelected] = React.useState(false);
  const openNowFilter: SelectableStaticFilter = React.useMemo(
    () => ({
      filter: {
        kind: "fieldValue",
        fieldId: HOURS_FIELD,
        matcher: Matcher.OpenAt,
        value: "now",
      },
      selected: isOpenNowSelected,
      displayName: t("openNow", "Open Now"),
    }),
    [isOpenNowSelected]
  );

  const searchActions = useSearchActions();
  const searchFilters = useSearchState((state) => state.filters);

  const preserveMapView = React.useRef(false);

  const handleSearchAreaClick = (preserveView = false): void => {
    cancelMapSearch();
    if (mapCenter && mapRadius) {
      searchActions.setOffset(0);
      const locationFilter: SelectableStaticFilter = {
        selected: true,
        displayName: "",
        filter: {
          kind: "fieldValue",
          fieldId: LOCATION_FIELD,
          value: {
            lat: mapCenter.latitude,
            lng: mapCenter.longitude,
            radius: mapRadius,
            name: t("customSearchArea", "Custom Search Area"),
          },
          matcher: Matcher.Near,
        },
      };
      baseFilterRadius.current = mapRadius;
      automaticBaseRadiusAccuracy.current = null;
      setSelectedDistanceOption(null);
      setSelectedDistanceMeters(null);
      searchActions.setStaticFilters([locationFilter, openNowFilter]);
      preserveMapView.current = preserveView;
      searchActions.executeVerticalQuery();
      setSearchState("loading");
      setShowSearchAreaButton(false);
      updateLocationQuery(
        formatCoordinateQuery(
          mapCenter.latitude,
          mapCenter.longitude,
          mapRadius
        )
      );
      setShowCurrentLocationButton(true);
    }
  };

  const searchMapArea = React.useRef((): void => handleSearchAreaClick(true));
  React.useEffect((): void => {
    // Use the current map area and filters when the movement delay ends.
    searchMapArea.current = (): void => handleSearchAreaClick(true);
  });

  const handleCurrentLocationClick = (position: GeolocationPosition) => {
    cancelMapSearch();
    setShowSearchAreaButton(false);
    const { latitude, longitude, accuracy } = position.coords;
    baseFilterRadius.current = Math.max(accuracy, defaultRadiusMeters);
    automaticBaseRadiusAccuracy.current = accuracy;
    const radius = Math.max(
      accuracy,
      showDistanceOptions && selectedDistanceMeters
        ? selectedDistanceMeters
        : defaultRadiusMeters
    );
    const locationFilter = buildNearLocationFilterFromCoords(
      latitude,
      longitude,
      radius,
      t("currentLocation", "Current Location")
    );
    const nonLocationFilters = (searchFilters.static || []).filter(
      (staticFilter) =>
        staticFilter.filter.kind !== "fieldValue" ||
        ![LOCATION_FIELD, "builtin.region", COUNTRY_CODE_FIELD].includes(
          staticFilter.filter.fieldId
        )
    );
    searchActions.setOffset(0);
    searchActions.setStaticFilters([...nonLocationFilters, locationFilter]);
    preserveMapView.current = false;
    searchActions.executeVerticalQuery();
    setSearchState("loading");
    updateLocationQuery(formatCoordinateQuery(latitude, longitude, radius));
    setShowCurrentLocationButton(true);
  };

  const selectedFacets: string[] = React.useMemo(
    () =>
      facetFields?.selections
        ?.filter((selection) => selection.value !== undefined)
        ?.map((selection) => selection.value as string) ?? [],
    [facetFields]
  );
  React.useEffect(() => {
    searchActions.setFacetAllowList(selectedFacets);
  }, [searchActions, selectedFacets]);

  const filterDisplayName = useSearchState(
    (state) =>
      state.filters?.static?.find(
        (filter) =>
          filter.filter.kind === "fieldValue" &&
          (filter.filter.fieldId === LOCATION_FIELD ||
            filter.filter.fieldId === COUNTRY_CODE_FIELD)
      )?.displayName
  );

  const handleFilterSelect = (params: OnSelectParams) => {
    cancelMapSearch();
    setShowSearchAreaButton(false);
    const newDisplayName = params.newDisplayName;
    const filter = params.newFilter;

    let locationFilter: SelectableStaticFilter;
    let nearFilterValue: NearFilterValue | undefined;
    switch (filter.matcher) {
      case Matcher.Near: {
        nearFilterValue = filter.value as NearFilterValue;
        baseFilterRadius.current =
          configuredRadiusMeters ?? nearFilterValue.radius;
        automaticBaseRadiusAccuracy.current = null;
        const radius =
          showDistanceOptions && selectedDistanceMeters
            ? selectedDistanceMeters
            : baseFilterRadius.current;
        locationFilter = buildNearLocationFilterFromPrevious(
          nearFilterValue,
          newDisplayName,
          radius
        );
        break;
      }
      case Matcher.Equals: {
        baseFilterRadius.current = null;
        automaticBaseRadiusAccuracy.current = null;
        locationFilter = buildEqualsLocationFilter(filter, newDisplayName);
        break;
      }
      default: {
        throw new Error(`Unsupported matcher type: ${filter.matcher}`);
      }
    }

    searchActions.setOffset(0);
    searchActions.setStaticFilters([locationFilter, openNowFilter]);
    preserveMapView.current = false;
    searchActions.executeVerticalQuery();
    setSearchState("loading");
    updateLocationQuery(newDisplayName);
    setShowCurrentLocationButton(true);
    if (
      nearFilterValue?.lat &&
      nearFilterValue?.lng &&
      areValidCoordinates(nearFilterValue.lat, nearFilterValue.lng)
    ) {
      setMapCenter({
        latitude: nearFilterValue.lat,
        longitude: nearFilterValue.lng,
      });
      setMapRadius(
        showDistanceOptions && selectedDistanceMeters
          ? selectedDistanceMeters
          : (baseFilterRadius.current ?? nearFilterValue.radius)
      );
    }
  };

  const searchLoading: boolean | undefined = useSearchState(
    (state) => state.searchStatus.isLoading
  );
  const [searchState, setSearchState] =
    React.useState<SearchState>("not started");

  React.useEffect(() => {
    if (!searchLoading && searchState === "loading") {
      setSearchState("complete");
    }
  }, [searchLoading, searchState]);

  React.useEffect(() => {
    const unitChanged = previousDistanceUnit.current !== distanceUnit;
    previousDistanceUnit.current = distanceUnit;
    if (unitChanged && automaticBaseRadiusAccuracy.current !== null) {
      baseFilterRadius.current = Math.max(
        automaticBaseRadiusAccuracy.current,
        defaultRadiusMeters
      );
    }
    if (selectedDistanceOption === null) {
      setSelectedDistanceMeters(null);
      return;
    }

    const radius = toMeters(selectedDistanceOption, distanceUnit);
    setSelectedDistanceMeters(radius);
    if (unitChanged) {
      const updatedFilters = updateRadiusInNearFiltersOnLocationField(
        searchFilters.static || [],
        radius
      );
      searchActions.setStaticFilters(updatedFilters);
      searchActions.setOffset(0);
      preserveMapView.current = false;
      executeSearch(searchActions);
      setSearchState("loading");
    }
  }, [
    distanceUnit,
    defaultRadiusMeters,
    selectedDistanceOption,
    searchActions,
    searchFilters.static,
  ]);

  const resultsRef = React.useRef<Array<HTMLDivElement | null>>([]);
  const resultsContainer = React.useRef<HTMLDivElement>(null);
  const [mobileResults, setMobileResults] = React.useState<Result<Location>[]>(
    []
  );
  // Tracks the selected pin index to highlight the corresponding result card.
  const [selectedResultIndex, setSelectedResultIndex] = React.useState<
    number | null
  >(null);

  const setResultsRef = React.useCallback((index: number) => {
    if (!resultsRef?.current) return null;
    return (result: HTMLDivElement) => (resultsRef.current[index] = result);
  }, []);

  const scrollToResult = React.useCallback(
    (result: Result<Location> | undefined) => {
      if (result) {
        if (typeof result.index === "number") {
          setSelectedResultIndex(result.index);
        }
        let scrollPos = 0;
        // the search results that are listed above this result
        const previousResultsRef = resultsRef.current.filter(
          (r, index) => r && result.index && index < result.index
        );

        // sum up the height of all search results that are listed above this result
        if (previousResultsRef.length > 0) {
          scrollPos = previousResultsRef
            .map((elem) => elem?.scrollHeight ?? 0)
            .reduce((total, height) => total + height);
        }

        resultsContainer.current?.scroll({
          top: scrollPos,
          behavior: "smooth",
        });
      } else {
        setSelectedResultIndex(null);
      }
    },
    []
  );

  const markerOptionsOverride = React.useCallback(
    (selected: boolean): MapMarkerOptions => {
      return {
        offset: (selected ? [0, -21] : [0, -14]) as [number, number],
      };
    },
    []
  );

  const getResultCardProps = React.useCallback(
    (entityType?: LocatorEntityType) => {
      const existingConfig = (resultCardConfigs ?? []).find(
        (item) => item.props.entityType === entityType
      );
      if (existingConfig) {
        return existingConfig.props;
      }

      return DEFAULT_LOCATOR_RESULT_CARD_PROPS;
    },
    [resultCardConfigs]
  );

  const CardComponent = React.useCallback(
    (result: CardProps<Location>) => {
      let resultCardProps = DEFAULT_LOCATOR_RESULT_CARD_PROPS;
      const resultEntityType = result.result.entityType;
      if (resultEntityType && isLocatorEntityType(resultEntityType)) {
        resultCardProps = getResultCardProps(resultEntityType);
      } else {
        console.warn(
          "Unexpected entityType from search result: ",
          resultEntityType
        );
      }
      return (
        <LocatorResultCard
          {...result}
          resultCardProps={resultCardProps}
          isSelected={result.result.index === selectedResultIndex}
          distanceDisplay={distanceDisplay}
          distanceUnit={distanceUnit}
          searchLocationName={filterDisplayName}
        />
      );
    },
    [
      distanceDisplay,
      distanceUnit,
      filterDisplayName,
      getResultCardProps,
      selectedResultIndex,
    ]
  );

  const locationStylesConfig = React.useMemo(() => {
    const config: LocationStyleConfig = {};
    (locationStyles ?? []).forEach((locationStyle) => {
      const entityType = locationStyle.entityType;
      if (!entityType) return;
      const iconValue =
        locationStyle.pinIcon?.type === "icon"
          ? locationStyle.pinIcon.iconName
          : undefined;
      const customImageValue =
        locationStyle.pinIcon?.type === "customImage"
          ? resolveLocalizedAssetImage(
              locationStyle.pinIcon.image,
              i18n.language
            )
          : undefined;
      const customImageUrl = customImageValue?.url?.trim();
      config[entityType] = {
        color: locationStyle.pinColor,
        icon:
          typeof iconValue === "string" ? makiIconMap[iconValue] : undefined,
        customImage: customImageUrl
          ? {
              url: customImageUrl,
              width: locationStyle.pinIcon?.width,
              aspectRatio: locationStyle.pinIcon?.aspectRatio,
            }
          : undefined,
      };
    });
    return config;
  }, [i18n.language, locationStyles]);

  const initialMapCenter = React.useMemo(
    () => getConfiguredMapCenterOrDefault(mapStartingLocation),
    [mapStartingLocation]
  );
  const [centerCoords, setCenterCoords] =
    React.useState<Coordinate>(initialMapCenter);
  const [isInitialMapLocationResolved, setIsInitialMapLocationResolved] =
    React.useState(false);
  const canShowMoreMobileResults =
    isMobile && mobileResults.length < resultCount;

  const mapProps = React.useMemo(
    () => ({
      mapStyle,
      preserveMapView,
      centerCoords,
      onDragHandler: handleDrag,
      scrollToResult,
      markerOptionsOverride,
      locationStyleConfig: locationStylesConfig,
    }),
    [
      centerCoords,
      handleDrag,
      mapStyle,
      markerOptionsOverride,
      scrollToResult,
      locationStylesConfig,
    ]
  );

  const initializationInputsRef = React.useRef({
    urlNavigationVersion,
    initialMapCenter,
    searchActions,
    configuredRadiusMeters,
    initialDefaultRadiusMeters,
  });
  const initializationCompleted = React.useRef(false);
  React.useEffect(() => {
    const previousInputs = initializationInputsRef.current;
    initializationInputsRef.current = {
      urlNavigationVersion,
      initialMapCenter,
      searchActions,
      configuredRadiusMeters,
      initialDefaultRadiusMeters,
    };
    // Changing only the default unit should update the active distance filter
    // without restarting location initialization.
    if (
      initializationCompleted.current &&
      selectedDistanceOption !== null &&
      previousInputs.urlNavigationVersion === urlNavigationVersion &&
      previousInputs.initialMapCenter === initialMapCenter &&
      previousInputs.searchActions === searchActions &&
      previousInputs.configuredRadiusMeters === configuredRadiusMeters &&
      previousInputs.initialDefaultRadiusMeters !== initialDefaultRadiusMeters
    ) {
      return;
    }

    initializationCompleted.current = false;
    let isCancelled = false;
    const getActiveDistanceMeters = () => {
      const { selectedDistanceOption, distanceUnit } =
        currentDistanceSelection.current;
      return selectedDistanceOption === null
        ? null
        : toMeters(selectedDistanceOption, distanceUnit);
    };
    const queryParams = new URLSearchParams(window.location.search);
    const initialLocationParam = queryParams.has(LOCATION_QUERY_KEY)
      ? queryParams.get(LOCATION_QUERY_KEY)
      : queryParams.get(INITIAL_LOCATION_KEY);

    const resolveLocationAndSearch = async () => {
      setIsInitialMapLocationResolved(false);
      setCenterCoords(initialMapCenter);
      setMapCenter(initialMapCenter);

      const activeDistanceMeters = getActiveDistanceMeters();
      const radius =
        showDistanceOptions && activeDistanceMeters
          ? activeDistanceMeters
          : initialDefaultRadiusMeters;
      baseFilterRadius.current = initialDefaultRadiusMeters;
      automaticBaseRadiusAccuracy.current = 0;
      // default location filter to configured starting location or NYC
      let initialLocationFilter = buildNearLocationFilterFromCoords(
        initialMapCenter.latitude,
        initialMapCenter.longitude,
        radius
      );
      const doSearch = () => {
        if (isCancelled) {
          return;
        }
        searchActions.setVerticalLimit(RESULTS_LIMIT);
        searchActions.setOffset(0);
        searchActions.setStaticFilters(
          urlNavigationVersion === 0
            ? [initialLocationFilter]
            : [initialLocationFilter, openNowFilter]
        );
        preserveMapView.current = false;
        searchActions.executeVerticalQuery();
        setSearchState("loading");
        if (
          initialLocationFilter.filter.kind === "fieldValue" &&
          initialLocationFilter.filter.matcher === Matcher.Near
        ) {
          const filterValue = initialLocationFilter.filter
            .value as NearFilterValue;
          const nextCenterCoords: Coordinate = {
            longitude: filterValue.lng,
            latitude: filterValue.lat,
          };
          if (
            !isCancelled &&
            areValidCoordinates(
              nextCenterCoords.latitude,
              nextCenterCoords.longitude
            )
          ) {
            setCenterCoords(nextCenterCoords);
            setMapCenter(nextCenterCoords);
            setMapRadius(filterValue.radius);
          }
        }
        if (!isCancelled) {
          setIsInitialMapLocationResolved(true);
          initializationCompleted.current = true;
        }
      };

      const foundStartingLocationFromQueryParam = async (
        queryParam: string
      ): Promise<boolean> => {
        return searchActions
          .executeFilterSearch(queryParam, false, [
            {
              fieldApiName: LOCATION_FIELD,
              entityType: entityTypes[0] ?? DEFAULT_ENTITY_TYPE,
              fetchEntities: false,
            },
          ])
          .then((response: FilterSearchResponse | undefined) => {
            if (isCancelled) {
              return false;
            }
            const firstResult = response?.sections[0]?.results[0];
            const resultFilter = firstResult?.filter;
            if (!firstResult || !resultFilter) {
              return false;
            }

            switch (resultFilter.matcher) {
              case Matcher.Near: {
                const filterFromResult = resultFilter.value as NearFilterValue;
                baseFilterRadius.current =
                  configuredRadiusMeters ?? filterFromResult.radius;
                automaticBaseRadiusAccuracy.current = null;
                const activeDistanceMeters = getActiveDistanceMeters();
                initialLocationFilter = buildNearLocationFilterFromPrevious(
                  filterFromResult,
                  firstResult.value,
                  showDistanceOptions && activeDistanceMeters
                    ? activeDistanceMeters
                    : baseFilterRadius.current
                );
                return true;
              }
              case Matcher.Equals: {
                initialLocationFilter = buildEqualsLocationFilter(
                  resultFilter,
                  firstResult.value
                );
                baseFilterRadius.current = null;
                automaticBaseRadiusAccuracy.current = null;
                return true;
              }
              default: {
                return false;
              }
            }
          })
          .catch((e) => {
            console.warn("Filter search for initial location failed:", e);
            return false;
          });
      };

      // 1. Resolve coordinates directly, or search for a named location.
      //    q always takes precedence over initialLocation
      const coordinates = initialLocationParam
        ? parseCoordinateQuery(initialLocationParam)
        : undefined;
      if (coordinates) {
        baseFilterRadius.current = coordinates.radius;
        automaticBaseRadiusAccuracy.current = null;
        setSelectedDistanceOption(null);
        setSelectedDistanceMeters(null);
        initialLocationFilter = buildNearLocationFilterFromCoords(
          coordinates.lat,
          coordinates.lng,
          coordinates.radius,
          t("customSearchArea", "Custom Search Area")
        );
        doSearch();
        return;
      }
      if (
        initialLocationParam &&
        (await foundStartingLocationFromQueryParam(initialLocationParam))
      ) {
        doSearch();
        return;
      }

      if (isCancelled) {
        return;
      }

      try {
        // 2. Try to get user location via Geolocation API
        const location = await getUserLocation();
        if (isCancelled) {
          return;
        }
        const lat = location.coords.latitude;
        const lng = location.coords.longitude;
        setShowCurrentLocationButton(true);

        // Try to reverse-geocode the coordinates to a human-readable place name using Mapbox
        let displayName: string | undefined;
        try {
          if (mapboxApiKey) {
            const lang =
              (streamDocument.locale as string) ||
              (typeof navigator !== "undefined"
                ? navigator.language
                : undefined) ||
              "en";
            const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxApiKey}&types=place,region,country&limit=1&language=${encodeURIComponent(
              lang
            )}`;

            const res = await fetch(url);
            if (res.ok) {
              const data = await res.json();
              const feature = data.features && data.features[0];
              displayName = feature?.place_name || undefined;
            }
          }
        } catch (e) {
          console.warn("Reverse geocoding failed:", e);
        }
        if (isCancelled) {
          return;
        }
        const activeDistanceMeters = getActiveDistanceMeters();
        const currentDefaultRadiusMeters =
          configuredRadiusMeters ??
          toMeters(
            DEFAULT_RADIUS,
            currentDistanceSelection.current.distanceUnit
          );
        baseFilterRadius.current = Math.max(
          location.coords.accuracy,
          currentDefaultRadiusMeters
        );
        automaticBaseRadiusAccuracy.current = location.coords.accuracy;
        initialLocationFilter = buildNearLocationFilterFromCoords(
          lat,
          lng,
          Math.max(
            location.coords.accuracy,
            showDistanceOptions && activeDistanceMeters
              ? activeDistanceMeters
              : currentDefaultRadiusMeters
          ),
          displayName
        );
      } catch {
        // Fall back to configured starting location or default center.
      }

      doSearch();
    };

    resolveLocationAndSearch().catch((e) => {
      if (!isCancelled) {
        setIsInitialMapLocationResolved(true);
      }
      console.error("Failed perform search:", e);
    });
    return () => {
      isCancelled = true;
    };
  }, [
    urlNavigationVersion,
    initialMapCenter,
    searchActions,
    configuredRadiusMeters,
    initialDefaultRadiusMeters,
  ]);

  const handleOpenNowClick = (selected: boolean) => {
    if (selected === isOpenNowSelected) {
      // Prevents us from trying to set Open Now filter to false when it's not set
      return;
    }
    searchActions.setFilterOption({
      filter: {
        kind: "fieldValue",
        fieldId: HOURS_FIELD,
        matcher: Matcher.OpenAt,
        value: "now",
      },
      selected,
      displayName: t("openNow", "Open Now"),
    });
    setIsOpenNowSelected(selected);
    searchActions.setOffset(0);
    preserveMapView.current = false;
    executeSearch(searchActions);
  };

  const currentOffset = useSearchState((state) => state.vertical.offset);
  const previousOffset = React.useRef<number | undefined>(undefined);
  const prevIsMobile = React.useRef(isMobile);

  // Scroll to top when pagination changes
  React.useEffect(() => {
    if (
      !isMobile &&
      currentOffset !== previousOffset.current &&
      previousOffset.current !== undefined
    ) {
      resultsContainer.current?.scroll({
        top: 0,
        behavior: "smooth",
      });
    }
    previousOffset.current = currentOffset;
  }, [currentOffset, isMobile]);

  React.useEffect(() => {
    const switchedToMobile = isMobile && !prevIsMobile.current;

    prevIsMobile.current = isMobile;

    if (
      !switchedToMobile ||
      searchLoading !== false ||
      (currentOffset ?? 0) === 0
    ) {
      return;
    }

    // Always reload from offset 0 if switching to mobile
    setMobileResults([]);
    searchActions.setOffset(0);
    preserveMapView.current = false;
    executeSearch(searchActions);
    setSearchState("loading");
  }, [currentOffset, isMobile, searchActions, searchLoading]);

  React.useEffect(() => {
    if (!isMobile || searchLoading !== false) {
      return;
    }

    setMobileResults((previousResults) => {
      // Mobile keeps a single growing list: later offsets append, while
      // offset 0 replaces the list after a fresh search.
      return (currentOffset ?? 0) > 0 && searchResults.length > 0
        ? [...previousResults, ...searchResults]
        : searchResults;
    });
  }, [currentOffset, isMobile, searchLoading, searchResults]);

  const handleDistanceClick = (
    distance: number,
    distanceUnit: DistanceUnit
  ) => {
    const existingFilters = searchFilters.static || [];
    let updatedFilters: SelectableStaticFilter[];
    const distanceInMeters = toMeters(distance, distanceUnit);
    if (selectedDistanceOption === distance) {
      setSelectedDistanceMeters(null);
      setSelectedDistanceOption(null);
      // Restore the current location's base radius when deselecting a distance.
      updatedFilters = updateRadiusInNearFiltersOnLocationField(
        existingFilters,
        baseFilterRadius.current ?? defaultRadiusMeters
      );
    } else {
      setSelectedDistanceOption(distance);
      updatedFilters = updateRadiusInNearFiltersOnLocationField(
        existingFilters,
        distanceInMeters
      );
    }
    searchActions.setStaticFilters(updatedFilters);
    searchActions.setOffset(0);
    preserveMapView.current = false;
    executeSearch(searchActions);
  };

  const handleDistanceUnitChange = (nextUnit: DistanceUnit) => {
    if (nextUnit === distanceUnit) return;
    setDistanceUnitOverride(nextUnit);
  };

  const handleClearFiltersClick = () => {
    const existingFilters = searchFilters.static || [];
    // Restore the current location's base radius.
    const partiallyUpdatedFilters = updateRadiusInNearFiltersOnLocationField(
      existingFilters,
      baseFilterRadius.current ?? defaultRadiusMeters
    );
    const updatedFilters = deselectOpenNowFilters(partiallyUpdatedFilters);

    // Both open now and distance filters must be updated in the same setStaticFilters call to
    // avoid problems due to the asynchronous nature of state updates.
    searchActions.setStaticFilters(updatedFilters);
    searchActions.resetFacets();
    // Execute search to update AppliedFilters components
    searchActions.setOffset(0);
    preserveMapView.current = false;
    executeSearch(searchActions);
    setSelectedDistanceMeters(null);
    setSelectedDistanceOption(null);
  };

  // If something else causes the filters to update, check if the hours filter is still present
  // and toggle off the Open Now toggle if not.
  React.useEffect(() => {
    setIsOpenNowSelected(
      searchFilters.static
        ? !!searchFilters.static.find((staticFilter) => {
            return (
              staticFilter.filter.kind === "fieldValue" &&
              staticFilter.filter.fieldId === HOURS_FIELD &&
              staticFilter.selected === true
            );
          })
        : false
    );
  }, [searchFilters]);

  const hasFacetOptions =
    (
      useSearchState((state) =>
        state.filters.facets?.filter((f) => f.options.length)
      ) ?? []
    ).length > 0;
  const hasFilterModalToggle =
    openNowButton || showDistanceOptions || hasFacetOptions;
  const filterAccentColorCssVariable =
    getThemeColorCssValue(accentColor?.selectedColor) ??
    "var(--colors-palette-primary-dark)";
  const [showFilterModal, setShowFilterModal] = React.useState(false);
  const filterToggleButtonRef = React.useRef<HTMLButtonElement>(null);
  const filterModalCloseButtonRef = React.useRef<HTMLButtonElement>(null);
  const hasOpenedFilterModalRef = React.useRef(false);
  const resolvedHeading =
    (pageHeading?.title &&
      resolveComponentData(pageHeading.title, i18n.language, streamDocument)) ||
    t("findALocation", "Find a Location");

  const requireMapOptIn: boolean = streamDocument.__?.visualEditorConfig
    ? JSON.parse(streamDocument.__?.visualEditorConfig)?.requireMapOptIn
    : false;
  // If no opt-in is required, the map is already enabled.
  const [mapEnabled, setMapEnabled] = React.useState(!requireMapOptIn);
  const [mapElement, setMapElement] = React.useState<HTMLDivElement | null>(
    null
  );
  // Cancel pending searches when the prop or map is disabled, and on unmount.
  React.useEffect(
    () => cancelMapSearch,
    [autoSearchOnMapMove, mapEnabled, cancelMapSearch]
  );
  React.useEffect((): void => {
    cancelMapSearch();
    setShowSearchAreaButton(false);
  }, [urlNavigationVersion, cancelMapSearch]);
  // Adds unified [enable|disable]Map functions to the window.
  useEffect(() => {
    (window as any).enableMap = () => setMapEnabled(true);
    (window as any).disableMap = () => setMapEnabled(false);

    return () => {
      delete (window as any).enableMap;
      delete (window as any).disableMap;
    };
  }, []);

  useEffect(() => {
    if (showFilterModal) {
      hasOpenedFilterModalRef.current = true;
      filterModalCloseButtonRef.current?.focus();
      return;
    }

    if (hasOpenedFilterModalRef.current) {
      filterToggleButtonRef.current?.focus();
    }
  }, [showFilterModal]);

  return (
    <div className="components flex h-screen w-full mx-auto">
      {/* Left Section: FilterSearch + Results. Full width for small screens */}
      <div
        className="relative h-screen w-full md:w-2/5 lg:w-[40rem] flex flex-col md:min-w-[24rem]"
        id="locatorLeftDiv"
      >
        <div className="px-8 py-6 gap-4 flex flex-col">
          <Heading level={1} color={pageHeading?.color}>
            {resolvedHeading}
          </Heading>
          <FilterSearch
            searchFields={[
              {
                fieldApiName: LOCATION_FIELD,
                entityType: entityTypes[0] ?? DEFAULT_ENTITY_TYPE,
              },
            ]}
            onSelect={handleFilterSelect}
            placeholder={t("searchHere", "Search here...")}
            ariaLabel={t("findALocation", "Find a Location")}
            customCssClasses={{
              filterSearchContainer: "font-body-fontFamily",
              focusedOption: "bg-gray-200 hover:bg-gray-200 block",
              option: "hover:bg-gray-100 px-4 py-3",
              inputElement:
                "rounded-md p-4 h-11 font-body-fontFamily font-body-fontWeight text-body-fontSize placeholder:text-gray-700",
              currentLocationButton:
                "h-7 w-7 font-body-fontFamily font-body-fontWeight text-body-fontSize text-palette-primary-dark",
              label:
                "font-body-fontFamily font-body-fontWeight text-body-fontSize text-palette-primary-dark",
            }}
            showCurrentLocationButton={showCurrentLocationButton}
            geolocationProps={{
              handleClick: handleCurrentLocationClick,
              radius: fromMeters(defaultRadiusMeters, "mile"),
            }}
          />
          {showDistanceUnitToggle && (
            <div className="flex items-center justify-end gap-3 font-body-fontFamily text-body-sm-fontSize">
              <span>{t("distance", "Distance")}</span>
              <div
                role="group"
                aria-label={t("distance", "Distance")}
                className="inline-flex rounded-md border border-gray-300 overflow-hidden"
              >
                {DISTANCE_UNITS.map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    aria-label={translateDistanceUnit(t, unit, 2)}
                    aria-pressed={distanceUnit === unit}
                    onClick={() => handleDistanceUnitChange(unit)}
                    className={`px-3 py-1 font-bold ${
                      distanceUnit === unit
                        ? "bg-palette-primary text-palette-primary-contrast"
                        : "bg-white text-palette-primary-dark"
                    }`}
                  >
                    {unit === MILE ? "mi" : "km"}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="relative flex-1 flex flex-col min-h-0">
          <div className="px-8 py-4 text-body-fontSize border-y border-gray-300 inline-block">
            <div className="flex flex-row justify-between" id="levelWithModal">
              <ResultsCountSummary
                searchState={searchState}
                resultCount={resultCount}
                selectedDistanceOption={selectedDistanceOption}
                distanceUnit={distanceUnit}
                filterDisplayName={filterDisplayName}
              />
              {hasFilterModalToggle && (
                <button
                  ref={filterToggleButtonRef}
                  className="inline-flex justify-between items-center gap-2 bg-white font-bold font-body-fontFamily text-body-sm-fontSize"
                  style={{ color: filterAccentColorCssVariable }}
                  onClick={() => setShowFilterModal((prev) => !prev)}
                  aria-haspopup="dialog"
                  aria-expanded={showFilterModal}
                  aria-controls="locator-filter-modal"
                >
                  {t("filter", "Filter")}
                  <FaSlidersH />
                </button>
              )}
            </div>
            <div className="flex flex-row justify-between">
              <AppliedFilters
                hiddenFields={[LOCATION_FIELD, COUNTRY_CODE_FIELD]}
                customCssClasses={{
                  removableFilter:
                    "text-md font-normal mt-2 mb-0 font-body-fontFamily",
                  clearAllButton: "hidden",
                  appliedFiltersContainer: "mt-0 mb-0",
                }}
              />
            </div>
          </div>
          {resultCount > 0 && (
            <div
              id="innerDiv"
              className="md:flex-1 md:overflow-y-auto"
              ref={resultsContainer}
            >
              {isMobile ? (
                <MobileLocatorResultsSection
                  CardComponent={CardComponent}
                  results={mobileResults}
                  hasMoreResults={canShowMoreMobileResults}
                  handleShowMoreResults={() => {
                    if (searchLoading || mobileResults.length >= resultCount) {
                      return;
                    }

                    searchActions.setOffset(mobileResults.length);
                    preserveMapView.current = false;
                    executeSearch(searchActions);
                    setSearchState("loading");
                  }}
                />
              ) : (
                <VerticalResults
                  CardComponent={CardComponent}
                  setResultsRef={setResultsRef}
                />
              )}
            </div>
          )}
          {!isMobile && resultCount > RESULTS_LIMIT && (
            <div className="border-t border-gray-300 pt-4">
              <Pagination
                customCssClasses={{
                  selectedLabel:
                    "bg-palette-primary text-palette-primary-contrast border-palette-primary",
                }}
              />
            </div>
          )}
          <FilterModal
            showFilterModal={showFilterModal}
            showOpenNowOption={openNowButton}
            isOpenNowSelected={isOpenNowSelected}
            handleOpenNowClick={handleOpenNowClick}
            showDistanceOptions={showDistanceOptions}
            selectedDistanceOption={selectedDistanceOption}
            distanceUnit={distanceUnit}
            handleDistanceClick={handleDistanceClick}
            handleCloseModalClick={() => setShowFilterModal(false)}
            handleClearFiltersClick={handleClearFiltersClick}
            accentColorCssValue={filterAccentColorCssVariable}
            closeButtonRef={filterModalCloseButtonRef}
            keywordsDisplayName={keywordsDisplayName}
          />
        </div>
      </div>

      {/* Right Section: Map. Hidden for small screens */}
      <div
        id="locatorMapDiv"
        ref={setMapElement}
        className="md:flex-1 md:flex hidden relative"
      >
        {mapEnabled && isInitialMapLocationResolved && (
          <LocatorMap {...mapProps} mapElement={mapElement} />
        )}
        {mapEnabled && !isInitialMapLocationResolved && (
          <LoadingMapPlaceholder />
        )}
        {!mapEnabled && (
          <div className="flex items-center justify-center w-full h-full bg-gray-100">
            <div className="p-6">
              <Body
                className="text-gray-700 font-bold text-center"
                variant="lg"
              >
                {t(
                  "mapRequiresOptIn",
                  "This map can only be displayed if cookies are enabled"
                )}
              </Body>
              <div className="flex justify-center p-2">
                <Button
                  onClick={() => setMapEnabled(true)}
                  className="py-2 px-4 basis-full sm:w-auto justify-center"
                >
                  {t("enableCookies", "Enable Cookies")}
                </Button>
              </div>
            </div>
          </div>
        )}
        {showSearchAreaButton && !autoSearchOnMapMove && (
          <div className="absolute top-10 left-0 right-0 flex justify-center">
            <Button
              onClick={() => handleSearchAreaClick()}
              className="py-2 px-4 shadow-xl"
            >
              <Body>{t("searchThisArea", "Search This Area")}</Body>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
